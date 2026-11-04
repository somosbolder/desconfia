import { parseDevStartFloor } from "./devStart";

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
