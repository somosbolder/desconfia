import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { fetchAsInstitution } from "@/lib/institution/backend";

/** Errors of the back that the links page shows apart. */
const KNOWN_ERRORS = new Set(["group_exists", "invalid_group_name"]);

function unavailable(status: number): Response {
  const passThrough = [401, 403].includes(status) ? status : 502;
  return NextResponse.json({ error: "unavailable" }, { status: passThrough });
}

/**
 * Lists the institution's invite links, from GET /invite-links with the
 * institution's own access token. The back reads the institution from the
 * token, so this never sends a slug.
 */
export async function GET(): Promise<Response> {
  let response: Response | null;
  try {
    response = await fetchAsInstitution("/invite-links");
  } catch (error) {
    console.error("Invite links request failed", error);
    return unavailable(502);
  }
  if (!response) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  if (!response.ok) return unavailable(response.status);
  return NextResponse.json(await response.json());
}

/** Creates a link for a group name. The back derives the slug. */
export async function POST(request: NextRequest): Promise<Response> {
  const body = (await request.json().catch(() => null)) as {
    groupName?: unknown;
  } | null;
  const groupName =
    typeof body?.groupName === "string" ? body.groupName.trim() : "";
  if (!groupName) {
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }

  let response: Response | null;
  try {
    response = await fetchAsInstitution("/invite-links", {
      method: "POST",
      body: JSON.stringify({ groupName }),
    });
  } catch (error) {
    console.error("Invite link creation failed", error);
    return unavailable(502);
  }
  if (!response) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  if (response.ok) {
    return NextResponse.json(await response.json(), { status: 201 });
  }
  if (response.status === 400 || response.status === 409) {
    const detail = (await response.json().catch(() => null)) as {
      code?: unknown;
    } | null;
    const code = String(detail?.code ?? "");
    const error = KNOWN_ERRORS.has(code) ? code : "invalid";
    return NextResponse.json({ error }, { status: response.status });
  }
  return unavailable(response.status);
}
