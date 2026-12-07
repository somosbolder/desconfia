import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * First-touch invite cookie. The back writes it when a player opens an
 * invite link (#272) and reads it on every event. The value carries the
 * institution and group slugs and an HMAC-SHA256 of them, keyed by
 * `INVITE_COOKIE_SECRET`, so a player cannot forge or edit the pair to send
 * events to another institution's dashboard.
 *
 * Format: `v1.<base64url JSON {i, g}>.<base64url HMAC of "v1.<payload>">`.
 */
export const INVITE_COOKIE = "gp_invite";

export type InvitePair = { institutionSlug: string; groupSlug: string };

const VERSION = "v1";
/**
 * Longer than any real slug. A longer value is not looked up. The longest
 * institution slug is 105 characters: a name of 100, the most onboarding
 * accepts, plus the 5-character suffix of a collision.
 */
export const MAX_SLUG_LENGTH = 128;

function mac(data: string, secret: string): Buffer {
  return createHmac("sha256", secret).update(data).digest();
}

export function signInviteCookie(pair: InvitePair, secret: string): string {
  const payload = Buffer.from(
    JSON.stringify({ i: pair.institutionSlug, g: pair.groupSlug }),
  ).toString("base64url");
  const signed = `${VERSION}.${payload}`;
  return `${signed}.${mac(signed, secret).toString("base64url")}`;
}

/** The pair in a valid cookie. Null when absent, malformed or tampered. */
export function verifyInviteCookie(
  raw: string | undefined,
  secret: string,
): InvitePair | null {
  if (!raw) return null;
  const parts = raw.split(".");
  if (parts.length !== 3 || parts[0] !== VERSION) return null;
  const [, payload, signature] = parts;

  const expected = mac(`${VERSION}.${payload}`, secret);
  const given = Buffer.from(signature, "base64url");
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) {
    return null;
  }

  try {
    const { i, g } = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8"),
    ) as { i?: unknown; g?: unknown };
    if (
      typeof i !== "string" ||
      typeof g !== "string" ||
      i.length === 0 ||
      g.length === 0 ||
      i.length > MAX_SLUG_LENGTH ||
      g.length > MAX_SLUG_LENGTH
    ) {
      return null;
    }
    return { institutionSlug: i, groupSlug: g };
  } catch {
    return null;
  }
}
