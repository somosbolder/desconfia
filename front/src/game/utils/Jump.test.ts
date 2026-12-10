import { jumpHoldsAnim } from "./Jump";

describe("jumpHoldsAnim", () => {
  it("holds while she is in the air", () => {
    expect(jumpHoldsAnim(true, false, -300)).toBe(true);
    expect(jumpHoldsAnim(true, false, 200)).toBe(true);
  });

  it("ends once she lands, before the animation's last frame", () => {
    expect(jumpHoldsAnim(true, true, 0)).toBe(false);
  });

  it("holds while she still rises off the ground", () => {
    expect(jumpHoldsAnim(true, true, -300)).toBe(true);
  });

  it("never holds without a jump playing", () => {
    expect(jumpHoldsAnim(false, false, -300)).toBe(false);
    expect(jumpHoldsAnim(false, true, 0)).toBe(false);
  });
});
