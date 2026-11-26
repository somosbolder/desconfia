import {
  LOADING_BACKGROUNDS,
  pickLoadingBackground,
} from "./loadingBackgrounds";

describe("pickLoadingBackground", () => {
  it("maps the random value to an image across the whole list", () => {
    expect(pickLoadingBackground(() => 0)).toBe(LOADING_BACKGROUNDS[0]);
    expect(pickLoadingBackground(() => 0.5)).toBe(LOADING_BACKGROUNDS[1]);
    expect(pickLoadingBackground(() => 0.999)).toBe(
      LOADING_BACKGROUNDS[LOADING_BACKGROUNDS.length - 1],
    );
  });

  it("stays inside the list when random returns 1", () => {
    expect(pickLoadingBackground(() => 1)).toBe(
      LOADING_BACKGROUNDS[LOADING_BACKGROUNDS.length - 1],
    );
  });

  it("only lists images from the loading folder", () => {
    for (const path of LOADING_BACKGROUNDS) {
      expect(path).toMatch(/^\/assets\/loading\/[\w-]+\.png$/);
    }
  });
});
