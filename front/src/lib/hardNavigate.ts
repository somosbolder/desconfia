/**
 * Full-page navigation, not a Next.js soft navigation. Use when the session
 * cookie just changed and the client router cache or SessionProvider may
 * still hold the old one: a real request makes the middleware read the new
 * cookie. Its own module so tests can mock it.
 */
export function hardNavigate(path: string): void {
  window.location.assign(path);
}
