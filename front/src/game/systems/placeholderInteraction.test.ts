import type { InteractiveType } from "../types/InteractiveTypes";
import {
  DEFAULT_INTERACTION,
  getInteractionConfig,
  resolveInteractionPoint,
} from "./placeholderInteraction";

// A Tiled point object gets a fixed 128px rect centred on the point.
const AREA = { centerX: 1242, centerY: 2868, top: 2804, height: 128 };
const UNCONFIGURED_TYPE = "unconfigured" as InteractiveType;

describe("resolveInteractionPoint", () => {
  it("falls back to the area centre when the sprite is missing", () => {
    const point = resolveInteractionPoint(AREA, undefined, UNCONFIGURED_TYPE);

    expect(point.x).toBe(AREA.centerX);
    expect(point.y).toBe(AREA.centerY);
    expect(point.top).toBe(AREA.top);
    expect(point.height).toBe(AREA.height);
  });

  it("resolves a type with no table entry to the default centre config", () => {
    expect(getInteractionConfig(UNCONFIGURED_TYPE)).toEqual(
      DEFAULT_INTERACTION,
    );

    const point = resolveInteractionPoint(
      AREA,
      {
        x: AREA.centerX,
        y: AREA.centerY,
        displayWidth: 590,
        displayHeight: 530,
        originX: 0.5,
        originY: 0.5,
      },
      UNCONFIGURED_TYPE,
    );
    expect(point.x).toBe(AREA.centerX);
    expect(point.y).toBe(AREA.centerY);
  });
});
