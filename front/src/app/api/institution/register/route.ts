import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { backendUrl } from "@/lib/institution/backendUrl";

/** The back's message when the form rendered a replaced terms version. */
const OUTDATED_TERMS_MESSAGE = "Outdated terms version";

/**
 * Forwards the registration form to the back. The browser talks only to
 * Next.js, so the page works the same behind nginx and on `npm run dev`.
 * Only the fields the back accepts are forwarded: a slug sent by the client
 * never reaches it.
 */
export async function POST(request: NextRequest): Promise<Response> {
  const body = (await request.json().catch(() => null)) as {
    email?: unknown;
    password?: unknown;
    institutionName?: unknown;
    termsAccepted?: unknown;
    termsVersion?: unknown;
  } | null;
  if (!body) {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  let response: Response;
  try {
    response = await fetch(backendUrl("/auth/password/register"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: body.email,
        password: body.password,
        institutionName: body.institutionName,
        termsAccepted: body.termsAccepted,
        termsVersion: body.termsVersion,
      }),
    });
  } catch (err) {
    console.error("[register] back request failed:", err);
    return NextResponse.json({ error: "Registration failed" }, { status: 502 });
  }

  // 400 and 429 carry an instruction the page can act on: fix the form,
  // reload the terms or wait. Anything else is the back's problem.
  if (response.status === 400) {
    const detail = (await response.json().catch(() => null)) as {
      message?: unknown;
    } | null;
    const error =
      detail?.message === OUTDATED_TERMS_MESSAGE ? "outdated_terms" : "invalid";
    return NextResponse.json({ error }, { status: 400 });
  }
  if (!response.ok) {
    const status =
      response.status === 400 || response.status === 429
        ? response.status
        : 502;
    return NextResponse.json({ error: "Registration failed" }, { status });
  }
  return NextResponse.json({ registered: true });
}
