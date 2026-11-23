import { NextResponse } from "next/server";
import { fetchAsInstitution } from "@/lib/institution/backend";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Deletes one of the institution's invite links. The back deletes only a
 * link of the institution in the token, and answers 404 to any other.
 */
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const { id } = await params;
  if (!UUID.test(id)) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  let response: Response | null;
  try {
    response = await fetchAsInstitution(`/invite-links/${id}`, {
      method: "DELETE",
    });
  } catch (error) {
    console.error("Invite link deletion failed", error);
    return NextResponse.json({ error: "unavailable" }, { status: 502 });
  }
  if (!response) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  if (response.status === 204) return new Response(null, { status: 204 });
  if (response.status === 404) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  const status = [401, 403].includes(response.status) ? response.status : 502;
  return NextResponse.json({ error: "unavailable" }, { status });
}
