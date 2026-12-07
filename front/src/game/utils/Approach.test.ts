import { approachSpeed, approachSpot } from "./Approach";

const DISTANCE = 180;
const SPEED = 580;
const STEPS_PER_SECOND = 60;

describe("approachSpot", () => {
  it("stops left of a target on her right, facing it", () => {
    expect(approachSpot(700, 1000, DISTANCE)).toEqual({
      x: 820,
      faceLeft: false,
    });
  });

  it("stops right of a target on her left, facing it", () => {
    expect(approachSpot(1300, 1000, DISTANCE)).toEqual({
      x: 1180,
      faceLeft: true,
    });
  });

  it("keeps her side when she stands closer than the distance", () => {
    expect(approachSpot(990, 1000, DISTANCE)).toEqual({
      x: 820,
      faceLeft: false,
    });
    expect(approachSpot(1010, 1000, DISTANCE)).toEqual({
      x: 1180,
      faceLeft: true,
    });
  });

  it("takes the right side on the target's x", () => {
    expect(approachSpot(1000, 1000, DISTANCE)).toEqual({
      x: 1180,
      faceLeft: true,
    });
  });
});

describe("approachSpeed", () => {
  it("walks at full speed far from the spot", () => {
    expect(approachSpeed(300, SPEED, STEPS_PER_SECOND)).toBe(SPEED);
  });

  it("slows on the last step so the step ends on the spot", () => {
    const speed = approachSpeed(6, SPEED, STEPS_PER_SECOND);

    expect(speed / STEPS_PER_SECOND).toBeCloseTo(6);
  });

  it("stops within a pixel of the spot", () => {
    expect(approachSpeed(0.5, SPEED, STEPS_PER_SECOND)).toBe(0);
  });

  it("stops once past the spot", () => {
    expect(approachSpeed(-4, SPEED, STEPS_PER_SECOND)).toBe(0);
  });
});
