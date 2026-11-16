import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { backendUrl } from "@/lib/institution/backendUrl";

/**
 * Forwards the "forgot password" form to the back. The back answers the
 * same whether or not the e-mail has an account, and so does this route:
 * the page shows one message for every address.
 */
export async function POST(request: NextRequest): Promise<Response> {
  const body = (await request.json().catch(() => null)) as {
    email?: unknown;
  } | null;
  if (!body) {
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }

  let response: Response;
  try {
    response = await fetch(backendUrl("/auth/password/reset/request"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: body.email }),
    });
  } catch (err) {
    console.error("[password-reset/request] back request failed:", err);
    return NextResponse.json({ error: "unavailable" }, { status: 502 });
  }

  if (response.status === 400 || response.status === 429) {
    const error = response.status === 400 ? "invalid" : "too_many_requests";
    return NextResponse.json({ error }, { status: response.status });
  }
  if (!response.ok) {
    return NextResponse.json({ error: "unavailable" }, { status: 502 });
  }
  return NextResponse.json({ requested: true });
}
