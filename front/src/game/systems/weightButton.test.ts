import type * as Phaser from "phaser";
import { WEIGHT_BUTTON } from "../objects/WeightButtonConfig";
import {
  buttonPress,
  plateHeight,
  readWeightButtonSettings,
  standsOnButton,
} from "./weightButton";

function tiledButton(
  properties: { name: string; type: string; value: unknown }[],
): Phaser.Types.Tilemaps.TiledObject {
  return {
    id: 9,
    name: "WB_1",
    type: "WeightButton",
    x: 100,
    y: 200,
    point: true,
    properties,
  } as Phaser.Types.Tilemaps.TiledObject;
}

describe("readWeightButtonSettings", () => {
  it("reads the required weight and the door from Tiled", () => {
    const obj = tiledButton([
      { name: "door", type: "object", value: 12 },
      { name: "requiredWeight", type: "int", value: 2 },
    ]);

    expect(readWeightButtonSettings(obj)).toEqual({
      requiredWeight: 2,
      doorId: 12,
    });
  });

  it("takes the default weight and no door when both are left out", () => {
    expect(readWeightButtonSettings(tiledButton([]))).toEqual({
      requiredWeight: WEIGHT_BUTTON.DEFAULTS.requiredWeight,
      doorId: null,
    });
  });

  it("has no door when Tiled writes 0 for an empty object property", () => {
    const obj = tiledButton([{ name: "door", type: "object", value: 0 }]);

    expect(readWeightButtonSettings(obj).doorId).toBeNull();
  });

  it("warns and takes the default for a weight that is not a positive whole number", () => {
    const warn = jest.spyOn(console, "warn").mockImplementation(() => {});
    const obj = tiledButton([
      { name: "requiredWeight", type: "float", value: 1.5 },
    ]);

    expect(readWeightButtonSettings(obj).requiredWeight).toBe(
      WEIGHT_BUTTON.DEFAULTS.requiredWeight,
    );
    expect(warn).toHaveBeenCalledWith(
      '[WeightButton] "WB_1" has an invalid requiredWeight: 1.5',
    );
    warn.mockRestore();
  });
});

describe("buttonPress", () => {
  it("is up while no one stands on it", () => {
    expect(buttonPress(false, 3, 3, false)).toBe(0);
  });

  it("sinks by the weight carried, up to the required weight", () => {
    expect(buttonPress(true, 0, 3, false)).toBe(0);
    expect(buttonPress(true, 1, 3, false)).toBe(1);
    expect(buttonPress(true, 2, 3, false)).toBe(2);
    expect(buttonPress(true, 3, 3, false)).toBe(3);
    expect(buttonPress(true, 5, 3, false)).toBe(3);
  });

  it("stays fully down once latched, with or without Marli on it", () => {
    expect(buttonPress(false, 0, 3, true)).toBe(3);
    expect(buttonPress(true, 1, 3, true)).toBe(3);
  });
});

describe("plateHeight", () => {
  const { PLATE_HEIGHT, PRESS_DEPTH } = WEIGHT_BUTTON.LOOK;

  it("stands at full height when up", () => {
    expect(plateHeight(0, 3)).toBe(PLATE_HEIGHT);
  });

  it("sinks a share of the press depth for each unit of weight", () => {
    expect(plateHeight(1, 3)).toBeCloseTo(PLATE_HEIGHT - PRESS_DEPTH / 3);
    expect(plateHeight(2, 3)).toBeCloseTo(PLATE_HEIGHT - (PRESS_DEPTH * 2) / 3);
  });

  it("sinks the whole press depth when fully pressed", () => {
    expect(plateHeight(3, 3)).toBe(PLATE_HEIGHT - PRESS_DEPTH);
  });
});

describe("standsOnButton", () => {
  const plate = { left: 100, right: 116, topY: 180 };

  it("is true with the feet on the plate's top", () => {
    expect(
      standsOnButton({ left: 110, right: 122, bottom: 180 }, plate, 2),
    ).toBe(true);
  });

  it("is false with the feet beside the plate", () => {
    expect(
      standsOnButton({ left: 116, right: 128, bottom: 180 }, plate, 2),
    ).toBe(false);
  });

  it("is false with the feet on the floor, walking through the plate", () => {
    expect(
      standsOnButton({ left: 104, right: 112, bottom: 200 }, plate, 2),
    ).toBe(false);
  });

  it("is false with the feet in the air over it", () => {
    expect(
      standsOnButton({ left: 104, right: 112, bottom: 170 }, plate, 2),
    ).toBe(false);
  });
});
