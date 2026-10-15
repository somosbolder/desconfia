import { pickVariant, switchColor, switchSheet } from "./floorPuzzle";

const variants = [
  { answer: "blue", clues: ["Maria: azul"] },
  { answer: "yellow", clues: ["Maria: amarelo"] },
  { answer: "purple", clues: ["Maria: roxo"] },
];

describe("switchColor", () => {
  it("strips the switch_ prefix of the Tiled texture", () => {
    expect(switchColor("switch_blue")).toBe("blue");
    expect(switchColor("switch_purple")).toBe("purple");
  });

  it("keeps a bare color as is", () => {
    expect(switchColor("yellow")).toBe("yellow");
  });
});

describe("switchSheet", () => {
  it("uses the green sheet for the right switch", () => {
    expect(switchSheet("blue", true)).toBe("switch_blue_to_green");
  });

  it("uses the red sheet for a wrong switch", () => {
    expect(switchSheet("yellow", false)).toBe("switch_yellow_to_red");
  });
});

describe("pickVariant", () => {
  it("maps the random value onto the variants", () => {
    expect(pickVariant(variants, () => 0).answer).toBe("blue");
    expect(pickVariant(variants, () => 0.5).answer).toBe("yellow");
    expect(pickVariant(variants, () => 0.99).answer).toBe("purple");
  });

  it("never goes past the last variant", () => {
    expect(pickVariant(variants, () => 1).answer).toBe("purple");
  });
});
