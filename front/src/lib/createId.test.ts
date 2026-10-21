import { createId } from "./createId";

const UUID_V4 =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe("createId", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("uses crypto.randomUUID when available", () => {
    const randomUUID = jest
      .spyOn(crypto, "randomUUID")
      .mockReturnValue("11111111-1111-4111-8111-111111111111");

    expect(createId()).toBe("11111111-1111-4111-8111-111111111111");
    expect(randomUUID).toHaveBeenCalledTimes(1);
  });

  it("builds a UUID v4 from crypto.getRandomValues without randomUUID", () => {
    const randomUUID = crypto.randomUUID;
    Object.defineProperty(crypto, "randomUUID", {
      value: undefined,
      configurable: true,
    });

    const getRandomValues = jest.spyOn(crypto, "getRandomValues");

    try {
      const first = createId();
      const second = createId();

      expect(getRandomValues).toHaveBeenCalledTimes(2);
      expect(first).toMatch(UUID_V4);
      expect(second).toMatch(UUID_V4);
      expect(first).not.toBe(second);
    } finally {
      Object.defineProperty(crypto, "randomUUID", {
        value: randomUUID,
        configurable: true,
      });
    }
  });
});
