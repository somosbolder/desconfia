import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { fetchAsInstitution } from "@/lib/institution/backend";

/**
 * Forwards the account deletion to DELETE /auth/institution/me with the
 * institution's own access token. The back checks the password again and
 * deletes the account, its links and the events of its institution.
 */
export async function DELETE(request: NextRequest): Promise<Response> {
  const body = (await request.json().catch(() => null)) as {
    password?: unknown;
  } | null;
  if (typeof body?.password !== "string" || body.password.length === 0) {
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }

  let response: Response | null;
  try {
    response = await fetchAsInstitution("/auth/institution/me", {
      method: "DELETE",
      body: JSON.stringify({ password: body.password }),
    });
  } catch (error) {
    console.error("Account deletion request failed", error);
    return NextResponse.json({ error: "unavailable" }, { status: 502 });
  }
  if (!response) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  if (response.status === 204) {
    return new Response(null, { status: 204 });
  }
  if (response.status === 400) {
    const detail = (await response.json().catch(() => null)) as {
      code?: unknown;
    } | null;
    const error =
      detail?.code === "invalid_password" ? "invalid_password" : "invalid";
    return NextResponse.json({ error }, { status: 400 });
  }
  if (response.status === 429) {
    return NextResponse.json({ error: "too_many_requests" }, { status: 429 });
  }
  const status = [401, 403].includes(response.status) ? response.status : 502;
  return NextResponse.json({ error: "unavailable" }, { status });
}
