import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { backendUrl } from "@/lib/institution/backendUrl";

/** The back's message when the form rendered a replaced terms version. */
const OUTDATED_TERMS_MESSAGE = "Outdated terms version";
/** The back's code when the e-mail already has an account it keeps. */
const EMAIL_UNAVAILABLE_CODE = "email_unavailable";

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

  // 400, 409 and 429 carry an instruction the page can act on: fix the
  // form, reload the terms, use another e-mail or wait. Anything else is the
  // back's problem.
  if (response.status === 400) {
    const detail = (await response.json().catch(() => null)) as {
      message?: unknown;
    } | null;
    const error =
      detail?.message === OUTDATED_TERMS_MESSAGE ? "outdated_terms" : "invalid";
    return NextResponse.json({ error }, { status: 400 });
  }
  if (response.status === 409) {
    const detail = (await response.json().catch(() => null)) as {
      code?: unknown;
    } | null;
    // A 409 without the code is a slug taken by a concurrent registration.
    if (detail?.code === EMAIL_UNAVAILABLE_CODE) {
      return NextResponse.json({ error: "email_unavailable" }, { status: 409 });
    }
  }
  if (!response.ok) {
    const status = response.status === 429 ? 429 : 502;
    return NextResponse.json({ error: "Registration failed" }, { status });
  }
  // True when the account waits for the Bolder's release after the
  // confirmation, so the page can say so (#382).
  const detail = (await response.json().catch(() => null)) as {
    approvalRequired?: unknown;
  } | null;
  return NextResponse.json({
    registered: true,
    approvalRequired: detail?.approvalRequired === true,
  });
}
