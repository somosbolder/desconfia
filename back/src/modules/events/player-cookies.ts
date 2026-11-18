import type { Request } from "express";

/** Anonymous player id, a uuid v4 the Next middleware writes. */
export const DISTINCT_ID_COOKIE = "gp_distinct_id";
/** Institution slug of the first invite link the player opened. */
export const INVITE_INSTITUTION_COOKIE = "gp_invite_institution";
/** Group slug of the first invite link the player opened. */
export const INVITE_GROUP_COOKIE = "gp_invite_group";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** Longer than any real slug. A longer value is not looked up. */
const MAX_SLUG_LENGTH = 128;

export type PlayerCookies = {
  /** null without the cookie or with a value that is not a uuid. */
  userId: string | null;
  /** The raw invite pair, still to be checked against `invite_link`. */
  invite: { institutionSlug: string; groupSlug: string } | null;
};

/**
 * Reads the cookies the back needs from the Cookie header. The back has no
 * cookie-parser, and these three values are all it reads.
 */
export function parseCookieHeader(
  header: string | undefined,
): Map<string, string> {
  const cookies = new Map<string, string>();
  if (!header) return cookies;
  for (const part of header.split(";")) {
    const separator = part.indexOf("=");
    if (separator === -1) continue;
    const name = part.slice(0, separator).trim();
    if (!name || cookies.has(name)) continue;
    let value = part.slice(separator + 1).trim();
    if (value.startsWith('"') && value.endsWith('"') && value.length >= 2) {
      value = value.slice(1, -1);
    }
    try {
      cookies.set(name, decodeURIComponent(value));
    } catch {
      // A malformed escape is treated as an absent cookie.
    }
  }
  return cookies;
}

export function readPlayerCookies(request: Request): PlayerCookies {
  const cookies = parseCookieHeader(request.headers.cookie);

  const distinctId = cookies.get(DISTINCT_ID_COOKIE);
  const userId = distinctId && UUID.test(distinctId) ? distinctId : null;

  const institutionSlug = cookies.get(INVITE_INSTITUTION_COOKIE);
  const groupSlug = cookies.get(INVITE_GROUP_COOKIE);
  const invite =
    institutionSlug &&
    groupSlug &&
    institutionSlug.length <= MAX_SLUG_LENGTH &&
    groupSlug.length <= MAX_SLUG_LENGTH
      ? { institutionSlug, groupSlug }
      : null;

  return { userId, invite };
}
