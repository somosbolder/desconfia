import { identifyParticipant, parseParticipantId } from "./participant";

function makeClient(distinctId: string) {
  const client = {
    distinctId,
    get_distinct_id: () => client.distinctId,
    identify: jest.fn((id: string) => {
      client.distinctId = id;
    }),
    reset: jest.fn(),
  };
  return client;
}

describe("parseParticipantId", () => {
  it("reads the id from ?participante", () => {
    expect(parseParticipantId("?participante=P03")).toBe("P03");
    expect(parseParticipantId("?andar=4&participante=p_03")).toBe("p_03");
  });

  it("ignores a missing, empty or non-pseudonymous id", () => {
    expect(parseParticipantId("")).toBeNull();
    expect(parseParticipantId("?participante=")).toBeNull();
    expect(parseParticipantId("?participante=ana@exemplo.com")).toBeNull();
    expect(parseParticipantId("?participante=Ana%20Silva")).toBeNull();
    expect(parseParticipantId(`?participante=${"P".repeat(33)}`)).toBeNull();
  });
});

describe("identifyParticipant", () => {
  it("does nothing without the parameter", () => {
    const client = makeClient("anon-1");
    expect(identifyParticipant(client, "")).toBeNull();
    expect(client.reset).not.toHaveBeenCalled();
    expect(client.identify).not.toHaveBeenCalled();
  });

  it("resets the previous person and identifies the participant", () => {
    const client = makeClient("P02");
    expect(identifyParticipant(client, "?participante=P03")).toBe("P03");
    expect(client.reset).toHaveBeenCalledTimes(1);
    expect(client.identify).toHaveBeenCalledWith("P03");
    expect(client.get_distinct_id()).toBe("P03");
  });

  it("keeps the person on a reload of the same participant", () => {
    const client = makeClient("P03");
    expect(identifyParticipant(client, "?participante=P03")).toBe("P03");
    expect(client.reset).not.toHaveBeenCalled();
    expect(client.identify).not.toHaveBeenCalled();
  });
});
