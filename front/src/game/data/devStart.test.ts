import { parseDevStartFloor, parseDevStartLevel } from "./devStart";

describe("parseDevStartFloor", () => {
  it("reads the floor from ?andar outside production", () => {
    expect(parseDevStartFloor("?andar=4", "development")).toBe(4);
    expect(parseDevStartFloor("?x=1&andar=2", "staging")).toBe(2);
    expect(parseDevStartFloor("?andar=1", "development")).toBe(1);
  });

  it("is off in production", () => {
    expect(parseDevStartFloor("?andar=4", "production")).toBeNull();
  });

  it("ignores a missing or invalid floor", () => {
    expect(parseDevStartFloor("", "development")).toBeNull();
    expect(parseDevStartFloor("?andar=", "development")).toBeNull();
    expect(parseDevStartFloor("?andar=quatro", "development")).toBeNull();
    expect(parseDevStartFloor("?andar=2.5", "development")).toBeNull();
    expect(parseDevStartFloor("?andar=0", "development")).toBeNull();
  });
});

describe("parseDevStartLevel", () => {
  it("reads the level from ?fase outside production", () => {
    expect(parseDevStartLevel("?fase=2", "development")).toBe("level_02");
    expect(parseDevStartLevel("?andar=3&fase=2", "staging")).toBe("level_02");
  });

  it("is off in production", () => {
    expect(parseDevStartLevel("?fase=2", "production")).toBeNull();
  });

  it("ignores a missing or unknown level", () => {
    expect(parseDevStartLevel("", "development")).toBeNull();
    expect(parseDevStartLevel("?fase=", "development")).toBeNull();
    expect(parseDevStartLevel("?fase=9", "development")).toBeNull();
  });
});
