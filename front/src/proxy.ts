import { type NextRequest, NextResponse } from "next/server";

/** Anonymous player id. The back reads it as the `userId` of each game event. */
export const DISTINCT_ID_COOKIE = "gp_distinct_id";
const DISTINCT_ID_MAX_AGE_S = 400 * 24 * 60 * 60;

/**
 * Next 16 calls this file `proxy`, the old `middleware`. It gives every
 * visitor an anonymous id before the game sends its first event.
 */
export function proxy(request: NextRequest) {
  const response = NextResponse.next();
  if (request.cookies.has(DISTINCT_ID_COOKIE)) return response;

  response.cookies.set(DISTINCT_ID_COOKIE, crypto.randomUUID(), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: DISTINCT_ID_MAX_AGE_S,
    secure: process.env.NODE_ENV === "production",
  });
  return response;
}

export const config = {
  // Pages only: not the API, the Next build files or the public assets.
  matcher: [
    "/((?!api/|_next/static|_next/image|assets/|images/|favicon\\.ico).*)",
  ],
};
