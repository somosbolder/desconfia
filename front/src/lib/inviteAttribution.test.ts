import {
  CLAIM_PATH,
  claimPendingInvite,
  inviteFromSearch,
  inviteUrl,
  PENDING_INVITE_KEY,
  readPendingInvite,
  rememberInvite,
  startInviteAttribution,
} from "./inviteAttribution";

const fetchMock = jest.fn();

/** jsdom has no Response: the code only reads `status`, `ok` and `json`. */
function answer(status: number, body?: unknown) {
  fetchMock.mockResolvedValueOnce({
    status,
    ok: status >= 200 && status < 300,
    json: async () => body,
  });
}

beforeEach(() => {
  window.localStorage.clear();
  fetchMock.mockReset();
  global.fetch = fetchMock;
});

describe("inviteFromSearch", () => {
  it("reads the institution and the group of the link", () => {
    expect(inviteFromSearch("?institution=empresa-a&group=equipe-1")).toEqual({
      institution: "empresa-a",
      group: "equipe-1",
    });
  });

  it("reads an institution slug past 64 characters", () => {
    // A name of 100 characters plus the suffix of a slug collision.
    const institution = `${"a".repeat(100)}-1a2b`;
    const group = "a".repeat(64);

    expect(
      inviteFromSearch(`?institution=${institution}&group=${group}`),
    ).toEqual({ institution, group });
    rememberInvite({ institution, group });
    expect(readPendingInvite()).toEqual({ institution, group });
  });

  it.each([
    ["", "no parameters"],
    ["?institution=empresa-a", "no group"],
    [
      "?institution=Empresa A&group=equipe-1",
      "an institution that is not a slug",
    ],
    ["?institution=empresa-a&group=equipe--1", "a double hyphen"],
    [`?institution=empresa-a&group=${"a".repeat(65)}`, "a group too long"],
    [
      `?institution=${"a".repeat(129)}&group=equipe-1`,
      "an institution too long",
    ],
  ])("ignores %s, with %s", (search) => {
    expect(inviteFromSearch(search)).toBeNull();
  });
});

describe("rememberInvite", () => {
  it("keeps the first link the player opened", () => {
    rememberInvite({ institution: "empresa-a", group: "equipe-1" });
    rememberInvite({ institution: "empresa-b", group: "equipe-2" });

    expect(readPendingInvite()).toEqual({
      institution: "empresa-a",
      group: "equipe-1",
    });
  });

  it("ignores a stored value that is not a pair of slugs", () => {
    window.localStorage.setItem(PENDING_INVITE_KEY, '{"institution":"x"}');

    expect(readPendingInvite()).toBeNull();
  });
});

describe("claimPendingInvite", () => {
  const invite = { institution: "empresa-a", group: "equipe-1" };

  beforeEach(() => rememberInvite(invite));

  it("sends the pending pair to the back", async () => {
    answer(200, { status: "set" });

    expect(await claimPendingInvite()).toBe("set");
    const [path, init] = fetchMock.mock.calls[0];
    expect(path).toBe(CLAIM_PATH);
    expect(init.method).toBe("POST");
    expect(JSON.parse(init.body)).toEqual(invite);
  });

  it("calls nothing without a pending pair", async () => {
    window.localStorage.clear();

    expect(await claimPendingInvite()).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([
    "set",
    "kept",
    "unknown_link",
  ])("forgets the pair after %s", async (status) => {
    answer(200, { status });

    await claimPendingInvite();

    expect(readPendingInvite()).toBeNull();
  });

  it("keeps the pair until the player accepts the measurement", async () => {
    answer(200, { status: "no_consent" });

    await claimPendingInvite();

    expect(readPendingInvite()).toEqual(invite);
  });

  it.each([429, 503])("keeps the pair on a %i", async (status) => {
    answer(status);

    await claimPendingInvite();

    expect(readPendingInvite()).toEqual(invite);
  });

  it("keeps the pair on a network failure", async () => {
    fetchMock.mockRejectedValueOnce(new TypeError("offline"));

    expect(await claimPendingInvite()).toBeNull();
    expect(readPendingInvite()).toEqual(invite);
  });

  it("forgets a pair the back refuses with 400", async () => {
    answer(400, { message: "Invalid invite" });

    await claimPendingInvite();

    expect(readPendingInvite()).toBeNull();
  });
});

describe("startInviteAttribution", () => {
  it("claims the link of the URL, and again after the consent", async () => {
    answer(200, { status: "no_consent" });
    const stop = startInviteAttribution(
      "?institution=empresa-a&group=equipe-1",
    );
    await new Promise((resolve) => setTimeout(resolve, 0));

    answer(200, { status: "set" });
    window.dispatchEvent(new Event("cc:onFirstConsent"));
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(readPendingInvite()).toBeNull();

    stop();
    window.dispatchEvent(new Event("cc:onChange"));
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("claims the first link even when the URL brings another", async () => {
    rememberInvite({ institution: "empresa-a", group: "equipe-1" });
    answer(200, { status: "set" });

    const stop = startInviteAttribution(
      "?institution=empresa-b&group=equipe-2",
    );
    stop();

    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({
      institution: "empresa-a",
      group: "equipe-1",
    });
  });

  it("calls nothing on a page opened without a link", () => {
    startInviteAttribution("")();

    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("inviteUrl", () => {
  it("builds the game link that inviteFromSearch reads back", () => {
    const url = inviteUrl("https://desconfia.exemplo", "empresa-a", "equipe-1");

    expect(url).toBe(
      "https://desconfia.exemplo/game?institution=empresa-a&group=equipe-1",
    );
    expect(inviteFromSearch(new URL(url).search)).toEqual({
      institution: "empresa-a",
      group: "equipe-1",
    });
  });
});
