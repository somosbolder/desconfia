import { type NextRequest, NextResponse } from "next/server";
import { institutionGate, isInstitutionRoute } from "./institutionGate";
import {
  CONSENT_COOKIE,
  consentedCategories,
  MEASUREMENT,
} from "./lib/consent/categories";

/** Anonymous player id. The back reads it as the `userId` of each game event. */
export const DISTINCT_ID_COOKIE = "gp_distinct_id";
const DISTINCT_ID_MAX_AGE_S = 400 * 24 * 60 * 60;

/** True when the request carries consent to the dashboard measurement. */
export function hasMeasurementConsent(request: NextRequest): boolean {
  return consentedCategories(
    request.cookies.get(CONSENT_COOKIE)?.value,
  ).includes(MEASUREMENT);
}

/** Gives the response a new anonymous id, unless the request has one. */
export function setDistinctIdCookie(
  request: NextRequest,
  response: NextResponse,
): void {
  if (request.cookies.has(DISTINCT_ID_COOKIE)) return;
  response.cookies.set(DISTINCT_ID_COOKIE, crypto.randomUUID(), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: DISTINCT_ID_MAX_AGE_S,
    secure: process.env.NODE_ENV === "production",
  });
}

/**
 * Next 16 calls this file `proxy`, the old `middleware`, and allows only one.
 * It sends `/institution` routes through the dashboard's auth gate. It also
 * gives a visitor an anonymous id once they accept the dashboard measurement
 * in the cookie banner. Without that consent, no id is created. A visitor who
 * accepts on the current page gets the id from `POST /api/player`.
 */
export async function proxy(request: NextRequest) {
  const response = isInstitutionRoute(request.nextUrl.pathname)
    ? await institutionGate(request)
    : NextResponse.next();
  if (hasMeasurementConsent(request)) setDistinctIdCookie(request, response);
  return response;
}

export const config = {
  // Pages only: not the API, the Next build files or the public assets.
  matcher: [
    "/((?!api/|_next/static|_next/image|assets/|images/|favicon\\.ico).*)",
  ],
};
