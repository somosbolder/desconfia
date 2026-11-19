import type { Request } from "express";
import {
  INVITE_COOKIE,
  type InvitePair,
  verifyInviteCookie,
} from "./invite-cookie";

/** Anonymous player id, a uuid v4 the Next proxy writes after consent. */
export const DISTINCT_ID_COOKIE = "gp_distinct_id";
/**
 * Consent of the cookie banner, `vanilla-cookieconsent`, as URL-encoded
 * JSON with a `categories` array. Same contract as
 * `front/src/lib/consent/categories.ts`.
 */
export const CONSENT_COOKIE = "cc_cookie";
/** Consent category that allows the dashboard measurement. */
export const MEASUREMENT_CONSENT = "measurement";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type PlayerCookies = {
  /** null without the cookie or with a value that is not a uuid. */
  userId: string | null;
  /** The signed invite pair, still to be checked against `invite_link`. */
  invite: InvitePair | null;
  /** True when the player accepted the dashboard measurement. */
  measurementConsent: boolean;
};

/**
 * Reads the cookies the back needs from the Cookie header. The back has no
 * cookie-parser, and these three values are all it reads. `parseCookieHeader`
 * already decodes each value once.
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

function hasMeasurementConsent(raw: string | undefined): boolean {
  if (!raw) return false;
  try {
    const { categories } = JSON.parse(raw) as { categories?: unknown };
    return (
      Array.isArray(categories) && categories.includes(MEASUREMENT_CONSENT)
    );
  } catch {
    return false;
  }
}

export function readPlayerCookies(
  request: Request,
  inviteSecret: string,
): PlayerCookies {
  const cookies = parseCookieHeader(request.headers.cookie);

  const distinctId = cookies.get(DISTINCT_ID_COOKIE);
  const userId = distinctId && UUID.test(distinctId) ? distinctId : null;

  return {
    userId,
    invite: verifyInviteCookie(cookies.get(INVITE_COOKIE), inviteSecret),
    measurementConsent: hasMeasurementConsent(cookies.get(CONSENT_COOKIE)),
  };
}
