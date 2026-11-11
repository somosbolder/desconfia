import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { fetchAsInstitution } from "@/lib/institution/backend";

/**
 * Forwards onboarding to POST /auth/institution/onboarding with the
 * institution's own access token. The gameplate sent a shared upsert token
 * and a `userId` taken from the session; here the back reads the account
 * from the token, so the browser cannot onboard anyone but itself.
 */
export async function POST(request: NextRequest): Promise<Response> {
  const body = (await request.json().catch(() => null)) as {
    institutionName?: unknown;
    termsAccepted?: unknown;
    termsVersion?: unknown;
  } | null;
  const institutionName =
    typeof body?.institutionName === "string"
      ? body.institutionName.trim()
      : "";
  if (
    !institutionName ||
    body?.termsAccepted !== true ||
    typeof body.termsVersion !== "string"
  ) {
    return NextResponse.json(
      { error: "institutionName, termsAccepted and termsVersion are required" },
      { status: 400 },
    );
  }

  const response = await fetchAsInstitution("/auth/institution/onboarding", {
    method: "POST",
    body: JSON.stringify({
      institutionName,
      termsAccepted: true,
      termsVersion: body.termsVersion,
    }),
  });
  if (!response) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!response.ok) {
    const status = [400, 401, 403].includes(response.status)
      ? response.status
      : 502;
    return NextResponse.json({ error: "Onboarding failed" }, { status });
  }
  return NextResponse.json(await response.json());
}
