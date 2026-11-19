import type { Request } from "express";
import {
  signInviteCookie,
  verifyInviteCookie,
} from "../../../src/modules/events/invite-cookie";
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

const SECRET = "test-secret-with-at-least-32-characters";
const CONSENT = `cc_cookie=${encodeURIComponent(
  JSON.stringify({ categories: ["necessary", "measurement"] }),
)}`;

describe("readPlayerCookies", () => {
  it("returns no player, no invite and no consent without cookies", () => {
    expect(readPlayerCookies(request(), SECRET)).toEqual({
      userId: null,
      invite: null,
      measurementConsent: false,
    });
  });

  it("reads the player id, the signed invite pair and the consent", () => {
    const invite = signInviteCookie(
      { institutionSlug: "empresa-a", groupSlug: "equipe-1" },
      SECRET,
    );
    const cookies = readPlayerCookies(
      request(`${CONSENT}; gp_distinct_id=${DISTINCT_ID}; gp_invite=${invite}`),
      SECRET,
    );
    expect(cookies).toEqual({
      userId: DISTINCT_ID,
      invite: { institutionSlug: "empresa-a", groupSlug: "equipe-1" },
      measurementConsent: true,
    });
  });

  it("ignores a player id that is not a uuid", () => {
    expect(
      readPlayerCookies(request("gp_distinct_id=abc"), SECRET).userId,
    ).toBeNull();
  });

  it("has no consent without the measurement category", () => {
    const diagnostics = `cc_cookie=${encodeURIComponent(
      JSON.stringify({ categories: ["necessary", "analytics"] }),
    )}`;
    expect(
      readPlayerCookies(request(diagnostics), SECRET).measurementConsent,
    ).toBe(false);
    expect(
      readPlayerCookies(request("cc_cookie=broken"), SECRET).measurementConsent,
    ).toBe(false);
  });
});

describe("invite cookie", () => {
  const pair = { institutionSlug: "empresa-a", groupSlug: "equipe-1" };

  it("round-trips a signed pair", () => {
    expect(verifyInviteCookie(signInviteCookie(pair, SECRET), SECRET)).toEqual(
      pair,
    );
  });

  it("refuses a pair signed with another key", () => {
    const other = signInviteCookie(pair, "another-secret-with-32-characters!!");
    expect(verifyInviteCookie(other, SECRET)).toBeNull();
  });

  it("refuses an edited payload", () => {
    const [version, , signature] = signInviteCookie(pair, SECRET).split(".");
    const forged = Buffer.from(
      JSON.stringify({ i: "empresa-b", g: "equipe-1" }),
    ).toString("base64url");
    expect(
      verifyInviteCookie(`${version}.${forged}.${signature}`, SECRET),
    ).toBeNull();
  });

  it("refuses malformed values and slugs longer than any real one", () => {
    expect(verifyInviteCookie(undefined, SECRET)).toBeNull();
    expect(verifyInviteCookie("empresa-a", SECRET)).toBeNull();
    expect(verifyInviteCookie("v2.a.b", SECRET)).toBeNull();
    const long = { institutionSlug: "a".repeat(129), groupSlug: "equipe-1" };
    expect(
      verifyInviteCookie(signInviteCookie(long, SECRET), SECRET),
    ).toBeNull();
  });
});
