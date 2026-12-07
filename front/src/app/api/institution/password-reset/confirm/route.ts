import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { backendUrl } from "@/lib/institution/backendUrl";

/**
 * Forwards the token from the e-mail link and the new password to the back.
 * The back answers 401 to a link that is unknown, used or expired; the page
 * gets that as `invalid_link`, so it can offer to ask for a new one.
 */
export async function POST(request: NextRequest): Promise<Response> {
  const body = (await request.json().catch(() => null)) as {
    token?: unknown;
    newPassword?: unknown;
  } | null;
  if (!body) {
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }

  let response: Response;
  try {
    response = await fetch(backendUrl("/auth/password/reset/confirm"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        token: body.token,
        newPassword: body.newPassword,
      }),
    });
  } catch (err) {
    console.error("[password-reset/confirm] back request failed:", err);
    return NextResponse.json({ error: "unavailable" }, { status: 502 });
  }

  if (response.status === 401) {
    return NextResponse.json({ error: "invalid_link" }, { status: 400 });
  }
  if (response.status === 400) {
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }
  if (!response.ok) {
    return NextResponse.json({ error: "unavailable" }, { status: 502 });
  }
  return NextResponse.json({ updated: true });
}
