import { type NextRequest, NextResponse } from "next/server";
import {
  DISTINCT_ID_COOKIE,
  hasMeasurementConsent,
  setDistinctIdCookie,
} from "@/proxy";

/**
 * The anonymous player id follows the dashboard measurement consent. The
 * banner calls POST right after the person accepts, so the game can send
 * events without a reload, and DELETE when they withdraw it. The cookie is
 * HttpOnly, so only the server can set or clear it.
 */
export function POST(request: NextRequest): Response {
  if (!hasMeasurementConsent(request)) {
    return NextResponse.json({ error: "no_consent" }, { status: 403 });
  }
  const response = new NextResponse(null, { status: 204 });
  setDistinctIdCookie(request, response);
  return response;
}

export function DELETE(): Response {
  const response = new NextResponse(null, { status: 204 });
  response.cookies.delete(DISTINCT_ID_COOKIE);
  return response;
}
