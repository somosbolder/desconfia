import type { LevelDefinition } from "../data/LevelConfig";
import type { ContentJson } from "../types/GameDataTypes";
import { processModularData } from "./GameDataLoader";

function createLevelDef(
  overrides: Partial<LevelDefinition["data"]> = {},
): LevelDefinition {
  return {
    id: "test",
    levelNumber: 1,
    title: "Test Level",
    maxStars: 3,
    initialGrayscale: 0,
    map: {
      key: "test",
      json: "test.json",
      tileset: "tileset",
      tilesetImg: "tileset.png",
    },
    data: {
      collectibles: ["collectibles_0.json"],
      ...overrides,
    },
  };
}

function createContentJson(): ContentJson {
  return {
    collectibles: { COLLECTIBLE: {} },
  };
}

function keyedCache(responses: Record<string, unknown>) {
  return jest.fn().mockImplementation((key: string) => responses[key] ?? null);
}

describe("processModularData", () => {
  it("should merge collectibles data", () => {
    const levelDef = createLevelDef();
    const contentData = createContentJson();
    const cacheGet = keyedCache({
      collectibles_0: { collectibles: { COLLECTIBLE: { c1: { id: "c1" } } } },
    });

    processModularData(levelDef, contentData, cacheGet);

    expect(contentData.collectibles.COLLECTIBLE).toHaveProperty("c1");
  });

  it("should warn when data is missing", () => {
    const levelDef = createLevelDef();
    const contentData = createContentJson();
    const cacheGet = keyedCache({});
    const consoleWarn = jest.spyOn(console, "warn").mockImplementation();

    processModularData(levelDef, contentData, cacheGet);

    expect(consoleWarn).toHaveBeenCalledWith(
      expect.stringContaining("Could not load collectibles data"),
    );
    consoleWarn.mockRestore();
  });
});
