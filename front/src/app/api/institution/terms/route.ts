import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { fetchAsInstitution } from "@/lib/institution/backend";

/**
 * Forwards the re-acceptance of the terms to POST /auth/institution/terms
 * with the institution's own access token. Same trust boundary as
 * onboarding: the back reads the account from the token.
 */
export async function POST(request: NextRequest): Promise<Response> {
  const body = (await request.json().catch(() => null)) as {
    termsAccepted?: unknown;
    termsVersion?: unknown;
  } | null;
  if (body?.termsAccepted !== true || typeof body.termsVersion !== "string") {
    return NextResponse.json(
      { error: "termsAccepted and termsVersion are required" },
      { status: 400 },
    );
  }

  const response = await fetchAsInstitution("/auth/institution/terms", {
    method: "POST",
    body: JSON.stringify({
      termsAccepted: true,
      termsVersion: body.termsVersion,
    }),
  });
  if (!response) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!response.ok) {
    // 400 is the stale terms version: the page reacts to it by asking for a
    // reload. The others carry no instruction the page can act on.
    const status = [400, 401, 403].includes(response.status)
      ? response.status
      : 502;
    return NextResponse.json({ error: "Consent failed" }, { status });
  }
  return NextResponse.json({ termsAccepted: true });
}
