/**
 * Consent categories of the cookie banner, `vanilla-cookieconsent`. The
 * library keeps the choice in the `cc_cookie` cookie, as URL-encoded JSON
 * with a `categories` array. The proxy, the `/api/player` route and the back
 * read that cookie, so the names here are a contract with
 * `back/src/modules/events`.
 */
export const CONSENT_COOKIE = "cc_cookie";

/** Always on: session, game progress and the consent cookie itself. */
export const NECESSARY = "necessary";
/** Game events for the institution's dashboard and the `gp_distinct_id`. */
export const MEASUREMENT = "measurement";
/** PostHog and session replay, for technical diagnosis. */
export const DIAGNOSTICS = "analytics";

/** Fired on `window` when the person makes or changes the choice. */
export const CONSENT_CHANGED_EVENT = "desconfia:consent-changed";

/** Categories accepted in a `cc_cookie` value. Empty when unreadable. */
export function consentedCategories(raw: string | undefined | null): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(decodeURIComponent(raw)) as {
      categories?: unknown;
    };
    return Array.isArray(parsed.categories)
      ? parsed.categories.filter((c): c is string => typeof c === "string")
      : [];
  } catch {
    return [];
  }
}

/** Categories accepted in this browser, read from `document.cookie`. */
export function browserConsent(): string[] {
  if (typeof document === "undefined") return [];
  const prefix = `${CONSENT_COOKIE}=`;
  const entry = document.cookie
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(prefix));
  return consentedCategories(entry?.slice(prefix.length));
}

export function hasBrowserConsent(category: string): boolean {
  return browserConsent().includes(category);
}
