import { partBox, shapeBody, shapePart } from "./shapes";

describe("shape geometry", () => {
  it("cuts the top right corner of the square", () => {
    expect(shapePart("square", 0.5)).toBe("M 50 14 H 86 V 50 H 50 Z");
    expect(shapeBody("square", 0.5)).toBe("M 14 14 H 50 V 50 H 86 V 86 H 14 Z");
  });

  it("cuts the apex of the triangle", () => {
    expect(shapePart("triangle", 0.5)).toBe("M 50 10 L 70 48 L 30 48 Z");
  });

  it("cuts a wedge of the circle from twelve o'clock, clockwise", () => {
    // A quarter turn ends at three o'clock.
    expect(shapePart("circle", 0.25)).toBe(
      "M 50 50 L 50 14 A 36 36 0 0 1 86 50 Z",
    );
    // The rest of the circle takes the long way back to twelve o'clock.
    expect(shapeBody("circle", 0.25)).toBe(
      "M 50 50 L 86 50 A 36 36 0 1 1 50 14 Z",
    );
  });

  it("grows a fragment with its cut, so a larger one runs over the shape", () => {
    expect(shapePart("square", 0.4)).toBe("M 57.2 14 H 86 V 42.8 H 57.2 Z");
    expect(shapePart("square", 0.5)).not.toBe(shapePart("square", 0.4));
  });

  it("boxes each fragment where it sits in its shape", () => {
    expect(partBox("square", 0.5)).toEqual({
      x: 50,
      y: 14,
      width: 36,
      height: 36,
    });
    expect(partBox("triangle", 0.5)).toEqual({
      x: 30,
      y: 10,
      width: 40,
      height: 38,
    });
    // A quarter turn spans from the center to twelve and three o'clock.
    const quarter = partBox("circle", 0.25);
    expect(quarter.x).toBeCloseTo(50);
    expect(quarter.y).toBeCloseTo(14);
    expect(quarter.width).toBeCloseTo(36);
    expect(quarter.height).toBeCloseTo(36);
    // Past half a turn, the wedge reaches six o'clock.
    expect(partBox("circle", 0.6).height).toBeCloseTo(72);
  });
});
