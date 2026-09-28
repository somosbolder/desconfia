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
      npcs: ["npcs_0.json"],
      collectibles: ["collectibles_0.json"],
      ...overrides,
    },
  };
}

function createContentJson(): ContentJson {
  return {
    npcs: {},
    collectibles: { COLLECTIBLE: {} },
  };
}

function keyedCache(responses: Record<string, unknown>) {
  return jest.fn().mockImplementation((key: string) => responses[key] ?? null);
}

describe("processModularData", () => {
  it("should merge NPC data", () => {
    const levelDef = createLevelDef();
    const contentData = createContentJson();
    const cacheGet = keyedCache({
      npcs_0: { npcs: { npc1: { name: "Guide" } } },
    });

    processModularData(levelDef, contentData, cacheGet);

    expect(contentData.npcs).toHaveProperty("npc1");
  });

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
      expect.stringContaining("Could not load NPC data"),
    );
    consoleWarn.mockRestore();
  });
});
