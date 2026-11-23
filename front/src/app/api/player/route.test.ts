/**
 * @jest-environment node
 */
import { NextRequest } from "next/server";

// The proxy also runs the dashboard gate, which loads NextAuth.
jest.mock("@/auth.config", () => ({ auth: jest.fn() }));

import { DISTINCT_ID_COOKIE } from "@/proxy";
import { DELETE, POST } from "./route";

const CONSENTED = `cc_cookie=${encodeURIComponent(
  JSON.stringify({ categories: ["necessary", "measurement"] }),
)}`;

function request(cookie: string) {
  return new NextRequest("http://localhost/api/player", {
    method: "POST",
    headers: { cookie },
  });
}

describe("/api/player", () => {
  it("sets the anonymous id after the measurement consent", () => {
    const response = POST(request(CONSENTED)) as Response & {
      cookies: { get(name: string): { value: string } | undefined };
    };

    expect(response.status).toBe(204);
    expect(response.headers.get("set-cookie")).toContain(DISTINCT_ID_COOKIE);
  });

  it("refuses without the measurement consent", () => {
    expect(POST(request("")).status).toBe(403);
  });

  it("clears the id when the consent is withdrawn", () => {
    const response = DELETE();

    expect(response.status).toBe(204);
    expect(response.headers.get("set-cookie")).toMatch(
      new RegExp(`${DISTINCT_ID_COOKIE}=;`),
    );
  });
});
