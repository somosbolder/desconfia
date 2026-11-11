import { headers } from "next/headers";
import { getToken } from "next-auth/jwt";
import { backendUrl } from "./backendUrl";

/** Session cookie NextAuth uses over HTTPS. Over plain HTTP it drops the prefix. */
const SECURE_SESSION_COOKIE = "__Secure-authjs.session-token";

/**
 * The back's access token for the current request, read from the encrypted
 * NextAuth cookie. Server-only: the session sent to the browser never
 * carries it. Null when there is no session.
 */
export async function getBackendAccessToken(): Promise<string | null> {
  const requestHeaders = await headers();
  const cookie = requestHeaders.get("cookie") ?? "";
  const token = await getToken({
    req: { headers: requestHeaders },
    secret: process.env.AUTH_SECRET,
    secureCookie: cookie.includes(SECURE_SESSION_COOKIE),
  });
  return token?.accessToken ?? null;
}

/**
 * Calls an institutional route on the back as the logged-in institution.
 * The back reads the institution from the token, so this never sends a slug.
 */
export async function fetchAsInstitution(
  path: string,
  init: RequestInit = {},
): Promise<Response | null> {
  const accessToken = await getBackendAccessToken();
  if (!accessToken) return null;

  const requestHeaders = new Headers(init.headers);
  requestHeaders.set("Authorization", `Bearer ${accessToken}`);
  if (init.body) requestHeaders.set("Content-Type", "application/json");

  return fetch(backendUrl(path), {
    ...init,
    headers: requestHeaders,
    cache: "no-store",
  });
}
