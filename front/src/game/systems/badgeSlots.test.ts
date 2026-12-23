import { isBadgeShown } from "./badgeSlots";

describe("isBadgeShown", () => {
  it("shows the icon of an unlocked badge only", () => {
    expect(isBadgeShown("intocavel", ["intocavel"])).toBe(true);
    expect(isBadgeShown("passo_leve", ["intocavel"])).toBe(false);
  });

  it("shows every badge when the debug switch is on", () => {
    expect(isBadgeShown("passo_leve", [], true)).toBe(true);
  });
});
