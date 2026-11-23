import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { auth } from "./auth.config";

const INSTITUTION_ROUTE_PREFIX = "/institution";
const ONBOARDING_PATH = `${INSTITUTION_ROUTE_PREFIX}/onboarding`;
const TERMS_ACCEPT_PATH = `${INSTITUTION_ROUTE_PREFIX}/termos`;

/**
 * Auth gate of the institutional dashboard, ported from the gameplate. Only
 * `/institution` routes go through it. The game, `/login`, `/register`,
 * `/verify-email`, `/forgot-password` and `/reset-password` stay outside the
 * matcher, so a
 * player never needs a session and a locked-out institution can reset. The gameplate
 * middleware also set the anonymous player and first-touch cookies; that
 * part belongs to #272.
 */
export async function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const session = await auth();

  if (session?.user?.role !== "institution") {
    const redirectUrl = new URL("/login", request.url);
    redirectUrl.searchParams.set("redirect", path);
    return NextResponse.redirect(redirectUrl);
  }

  // An account without a slug onboards before anything else. Onboarding
  // also asks for the terms, so it comes before the terms gate: a new
  // account meets one form, not two, and never loops between them.
  if (!session.user.institutionSlug) {
    return path === ONBOARDING_PATH
      ? NextResponse.next()
      : NextResponse.redirect(new URL(ONBOARDING_PATH, request.url));
  }
  if (path === ONBOARDING_PATH) {
    return NextResponse.redirect(
      new URL(INSTITUTION_ROUTE_PREFIX, request.url),
    );
  }

  // Terms gate: an account whose acceptance a material revision retired
  // accepts again before it reaches the dashboard.
  if (!session.user.termsAccepted && path !== TERMS_ACCEPT_PATH) {
    return NextResponse.redirect(new URL(TERMS_ACCEPT_PATH, request.url));
  }
  if (session.user.termsAccepted && path === TERMS_ACCEPT_PATH) {
    return NextResponse.redirect(
      new URL(INSTITUTION_ROUTE_PREFIX, request.url),
    );
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/institution/:path*"],
};
