import {
  chargerMarkTexture,
  nearestWithin,
  pickVariant,
  switchColor,
  switchSheet,
} from "./floorPuzzle";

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

describe("chargerMarkTexture", () => {
  it("names the layer drawn over the charger after its Tiled mark", () => {
    expect(chargerMarkTexture("folder")).toBe("charger_mark_folder");
  });
});

describe("nearestWithin", () => {
  const chargers = [
    { id: "left", x: 1536, y: 4032 },
    { id: "right", x: 2352, y: 4032 },
  ];

  it("picks the closest point in range", () => {
    expect(nearestWithin(1600, 4032, chargers, 150)?.id).toBe("left");
    expect(nearestWithin(2300, 4032, chargers, 150)?.id).toBe("right");
  });

  it("finds nothing out of range", () => {
    expect(nearestWithin(1968, 4032, chargers, 150)).toBeUndefined();
  });

  it("leaves out a point exactly at the range", () => {
    expect(nearestWithin(1686, 4032, chargers, 150)).toBeUndefined();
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
