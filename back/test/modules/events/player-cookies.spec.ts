import type { Request } from "express";
import {
  parseCookieHeader,
  readPlayerCookies,
} from "../../../src/modules/events/player-cookies";
import { DISTINCT_ID } from "./fixtures";

function request(cookie?: string): Request {
  return { headers: cookie === undefined ? {} : { cookie } } as Request;
}

describe("parseCookieHeader", () => {
  it("reads names and decoded values", () => {
    const cookies = parseCookieHeader('a=1; b=empresa%20a; c="x"');
    expect(cookies.get("a")).toBe("1");
    expect(cookies.get("b")).toBe("empresa a");
    expect(cookies.get("c")).toBe("x");
  });

  it("keeps the first of a repeated name and skips a malformed value", () => {
    const cookies = parseCookieHeader("a=1; a=2; b=%E0%A4%A; c");
    expect(cookies.get("a")).toBe("1");
    expect(cookies.has("b")).toBe(false);
    expect(cookies.has("c")).toBe(false);
  });
});

describe("readPlayerCookies", () => {
  it("returns no player and no invite without cookies", () => {
    expect(readPlayerCookies(request())).toEqual({
      userId: null,
      invite: null,
    });
  });

  it("reads the player id and the invite pair", () => {
    const cookies = readPlayerCookies(
      request(
        `gp_distinct_id=${DISTINCT_ID}; gp_invite_institution=empresa-a; gp_invite_group=equipe-1`,
      ),
    );
    expect(cookies).toEqual({
      userId: DISTINCT_ID,
      invite: { institutionSlug: "empresa-a", groupSlug: "equipe-1" },
    });
  });

  it("ignores a player id that is not a uuid", () => {
    expect(readPlayerCookies(request("gp_distinct_id=abc")).userId).toBeNull();
  });

  it("needs both invite cookies", () => {
    expect(
      readPlayerCookies(request("gp_invite_institution=empresa-a")).invite,
    ).toBeNull();
    expect(
      readPlayerCookies(request("gp_invite_group=equipe-1")).invite,
    ).toBeNull();
  });

  it("ignores an invite slug longer than any real one", () => {
    const long = "a".repeat(129);
    expect(
      readPlayerCookies(
        request(`gp_invite_institution=${long}; gp_invite_group=equipe-1`),
      ).invite,
    ).toBeNull();
  });
});
