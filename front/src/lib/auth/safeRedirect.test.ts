import { safeRedirectTarget } from "./safeRedirect";

describe("safeRedirectTarget", () => {
  it("keeps a path under /institution", () => {
    expect(safeRedirectTarget("/institution/termos")).toBe(
      "/institution/termos",
    );
    expect(safeRedirectTarget("/institution")).toBe("/institution");
  });

  it.each([
    null,
    "",
    "/game",
    "https://evil.example/institution",
    "//evil.example/institution",
    "/institutional-phishing",
  ])("falls back to /institution for %p", (raw) => {
    expect(safeRedirectTarget(raw)).toBe("/institution");
  });
});
