import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { fetchAsInstitution } from "@/lib/institution/backend";

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const PHASE = /^level_\d{2}$/;
const MAX_GROUP_LENGTH = 128;

/**
 * The filters the BFF forwards, each with its format check. Any other
 * query key, such as an institution slug, is dropped: the back reads the
 * institution from the token.
 */
const FILTERS: Record<string, (value: string) => boolean> = {
  from: (value) => ISO_DATE.test(value),
  to: (value) => ISO_DATE.test(value),
  group: (value) => value.length > 0 && value.length <= MAX_GROUP_LENGTH,
  phase: (value) => PHASE.test(value),
};

const NO_STORE = { "Cache-Control": "private, no-store" };

/**
 * Forwards GET /dashboard/metrics to the back with the institution's own
 * access token. Replaces the Guardião's HogQL routes under /api/edital: the
 * dashboard reads only the back, never PostHog.
 */
export async function GET(request: NextRequest): Promise<Response> {
  const query = new URLSearchParams();
  for (const [key, isValid] of Object.entries(FILTERS)) {
    const value = request.nextUrl.searchParams.get(key);
    if (value === null || value === "") continue;
    if (!isValid(value)) {
      return NextResponse.json(
        { error: `Invalid ${key}` },
        { status: 400, headers: NO_STORE },
      );
    }
    query.set(key, value);
  }

  const search = query.toString();
  let response: Response | null;
  try {
    response = await fetchAsInstitution(
      `/dashboard/metrics${search ? `?${search}` : ""}`,
    );
  } catch (error) {
    console.error("Dashboard metrics request failed", error);
    return NextResponse.json(
      { error: "Metrics unavailable" },
      { status: 502, headers: NO_STORE },
    );
  }
  if (!response) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401, headers: NO_STORE },
    );
  }
  if (!response.ok) {
    const status = [400, 401, 403].includes(response.status)
      ? response.status
      : 502;
    return NextResponse.json(
      { error: "Metrics unavailable" },
      { status, headers: NO_STORE },
    );
  }
  return NextResponse.json(await response.json(), { headers: NO_STORE });
}
