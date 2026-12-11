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
 * Forwards a GET of the dashboard to the back, at `/dashboard/<route>`, with
 * the institution's own access token and only the known filters.
 */
export async function forwardDashboard(
  request: NextRequest,
  route: "metrics" | "benchmark",
): Promise<Response> {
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
      `/dashboard/${route}${search ? `?${search}` : ""}`,
    );
  } catch (error) {
    console.error(`Dashboard ${route} request failed`, error);
    return NextResponse.json(
      { error: "Dashboard unavailable" },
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
      { error: "Dashboard unavailable" },
      { status, headers: NO_STORE },
    );
  }
  return NextResponse.json(await response.json(), { headers: NO_STORE });
}
