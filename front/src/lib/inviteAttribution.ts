/**
 * First touch of an invite link, adapted from the Guardião
 * `lib/edital/campaign.ts` at e8a131ec. The rules stay: the first link a
 * player opens is the one that counts. The attribution moved from PostHog
 * properties to the `gp_invite` cookie, which the back signs and writes.
 *
 * The link opens the game before the cookie banner choice, so the pair waits
 * in `localStorage` until the player accepts the measurement. Then the game
 * sends it to `POST /api/v1/invite-links/claim`, and the back writes the
 * cookie. The pair alone identifies no one: it is the same for everyone in
 * the group.
 */

export const PENDING_INVITE_KEY = "desconfia:pendingInvite:v1";
export const CLAIM_PATH = "/api/v1/invite-links/claim";

/**
 * Events `vanilla-cookieconsent` v3 dispatches on `window` after it saves
 * the choice: the first one, each page load with a choice, and each change.
 */
export const CONSENT_EVENTS = [
  "cc:onFirstConsent",
  "cc:onConsent",
  "cc:onChange",
] as const;

/** Same shape and limits the back accepts in the claim body. */
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;
/**
 * An institution slug comes from a name of up to 100 characters and can pass
 * 64. The back accepts up to 128, the limit of the `gp_invite` cookie.
 */
const MAX_INSTITUTION_SLUG_LENGTH = 128;
/** The back cuts a group slug at 64 characters. */
const MAX_GROUP_SLUG_LENGTH = 64;

/**
 * The game URL of an invite link, as the dashboard shows it. The back checks
 * the pair when the player opens it.
 */
export function inviteUrl(
  origin: string,
  institutionSlug: string,
  groupSlug: string,
): string {
  const params = new URLSearchParams({
    institution: institutionSlug,
    group: groupSlug,
  });
  return `${origin}/game?${params}`;
}

export type PendingInvite = { institution: string; group: string };

export type ClaimStatus = "set" | "kept" | "unknown_link" | "no_consent";

function isSlug(value: string | null, max: number): value is string {
  return value !== null && value.length <= max && SLUG.test(value);
}

function isPair(institution: string | null, group: string | null): boolean {
  return (
    isSlug(institution, MAX_INSTITUTION_SLUG_LENGTH) &&
    isSlug(group, MAX_GROUP_SLUG_LENGTH)
  );
}

/** The pair in `?institution=<slug>&group=<slug>`, or null. */
export function inviteFromSearch(search: string): PendingInvite | null {
  const params = new URLSearchParams(search);
  const institution = params.get("institution");
  const group = params.get("group");
  return isPair(institution, group)
    ? { institution: institution as string, group: group as string }
    : null;
}

function storage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function readPendingInvite(): PendingInvite | null {
  try {
    const raw = storage()?.getItem(PENDING_INVITE_KEY);
    if (!raw) return null;
    const { institution, group } = JSON.parse(raw) as Partial<PendingInvite>;
    return isPair(institution ?? null, group ?? null)
      ? { institution: institution as string, group: group as string }
      : null;
  } catch {
    return null;
  }
}

/** Keeps the first pending pair: a second link before the claim is ignored. */
export function rememberInvite(invite: PendingInvite): void {
  if (readPendingInvite()) return;
  try {
    storage()?.setItem(PENDING_INVITE_KEY, JSON.stringify(invite));
  } catch {
    // Without storage, the claim still runs on this page load.
  }
}

function forgetInvite(): void {
  try {
    storage()?.removeItem(PENDING_INVITE_KEY);
  } catch {
    // Nothing to clean.
  }
}

/**
 * Sends the pending pair to the back. The pair stays pending only while the
 * player has not accepted the measurement, and on a 429, a 5xx or a network
 * failure. Any other answer settles it: the cookie was written, the player
 * already had one, or the link does not exist.
 */
export async function claimPendingInvite(
  invite: PendingInvite | null = readPendingInvite(),
): Promise<ClaimStatus | null> {
  if (!invite) return null;
  let response: Response;
  try {
    response = await fetch(CLAIM_PATH, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify(invite),
    });
  } catch {
    return null;
  }
  if (response.status === 429 || response.status >= 500) return null;
  if (!response.ok) {
    forgetInvite();
    return null;
  }
  const { status } = (await response.json().catch(() => ({}))) as {
    status?: ClaimStatus;
  };
  if (status !== "no_consent") forgetInvite();
  return status ?? null;
}

/**
 * Runs on the game page: remembers the link in the URL and claims it now,
 * then again after each consent choice. Returns the cleanup.
 */
export function startInviteAttribution(search: string): () => void {
  const fromUrl = inviteFromSearch(search);
  if (fromUrl) rememberInvite(fromUrl);
  // Without storage, the pair in the URL is still claimed on this load.
  void claimPendingInvite(readPendingInvite() ?? fromUrl);

  const onConsent = () => void claimPendingInvite();
  for (const name of CONSENT_EVENTS) {
    window.addEventListener(name, onConsent);
  }
  return () => {
    for (const name of CONSENT_EVENTS) {
      window.removeEventListener(name, onConsent);
    }
  };
}
