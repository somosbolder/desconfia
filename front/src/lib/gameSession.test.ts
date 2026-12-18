import { countInSession, resetGameSessionForTests } from "./gameSession";

describe("countInSession", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    resetGameSessionForTests();
  });

  it("counts each key on its own, from 1", () => {
    expect(countInSession("boss:level_02")).toBe(1);
    expect(countInSession("boss:level_02")).toBe(2);
    expect(countInSession("boss:level_03")).toBe(1);
  });

  it("starts over in a new session", () => {
    countInSession("boss:level_02");
    window.sessionStorage.clear();
    expect(countInSession("boss:level_02")).toBe(1);
  });

  it("starts over from a broken entry", () => {
    window.sessionStorage.setItem("desconfia:gameSessionCounts", "{broken");
    expect(countInSession("boss:level_02")).toBe(1);
  });
});
