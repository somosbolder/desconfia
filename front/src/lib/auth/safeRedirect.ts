const INSTITUTION_PATH = "/institution";

/**
 * The middleware sends `?redirect=` with the institution route it bounced
 * the user from. Accept it back only as a same-origin path under
 * `/institution`. An absolute URL or a protocol-relative `//host` would turn
 * the login page into an open redirect.
 */
export function safeRedirectTarget(raw: string | null): string {
  if (
    !raw ||
    raw.startsWith("//") ||
    !(raw === INSTITUTION_PATH || raw.startsWith(`${INSTITUTION_PATH}/`))
  ) {
    return INSTITUTION_PATH;
  }
  return raw;
}
