import type * as Phaser from "phaser";
import {
  MAP_BADGE_TYPE,
  MAP_IMAGE_TYPE,
  parseMapBadges,
  parseMapImages,
  resolveMapFilePath,
} from "./mapImages";

const MAP_PATH = "maps/office-mvp/map.json";

function tiledObject(
  overrides: Partial<Phaser.Types.Tilemaps.TiledObject>,
): Phaser.Types.Tilemaps.TiledObject {
  return {
    id: 1,
    name: "Controls",
    type: MAP_IMAGE_TYPE,
    x: 8,
    y: 8,
    width: 66,
    height: 25,
    ...overrides,
  };
}

describe("resolveMapFilePath", () => {
  it("resolves a path relative to the map file", () => {
    expect(resolveMapFilePath(MAP_PATH, "../../misc/controls.png")).toBe(
      "misc/controls.png",
    );
  });

  it("keeps a path next to the map file", () => {
    expect(resolveMapFilePath(MAP_PATH, "./sign.png")).toBe(
      "maps/office-mvp/sign.png",
    );
  });
});

describe("parseMapImages", () => {
  it("reads an Image object with its file and depth", () => {
    const spots = parseMapImages(
      [
        {
          objects: [
            tiledObject({
              properties: [
                {
                  name: "image",
                  type: "file",
                  value: "../../misc/controls.png",
                },
                { name: "depth", type: "int", value: 5 },
              ],
            }),
          ],
        },
      ],
      MAP_PATH,
    );

    expect(spots).toEqual([
      {
        name: "Controls",
        textureKey: "map_image:misc/controls.png",
        path: "misc/controls.png",
        x: 8,
        y: 8,
        width: 66,
        height: 25,
        rotation: 0,
        depth: 5,
      },
    ]);
  });

  it("skips an Image object without an image property", () => {
    const warn = jest.spyOn(console, "warn").mockImplementation(() => {});

    const spots = parseMapImages([{ objects: [tiledObject({})] }], MAP_PATH);

    expect(spots).toEqual([]);
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });

  it("ignores other object types and layers without objects", () => {
    const spots = parseMapImages(
      [{}, { objects: [tiledObject({ type: "LevelTransition" })] }],
      MAP_PATH,
    );

    expect(spots).toEqual([]);
  });
});

describe("parseMapBadges", () => {
  it("reads a Badge object with its badge id", () => {
    const spots = parseMapBadges([
      {
        objects: [
          tiledObject({
            name: "FirstLevel",
            type: MAP_BADGE_TYPE,
            width: 18,
            height: 18,
            properties: [
              { name: "badge", type: "string", value: "primeira_manutencao" },
            ],
          }),
        ],
      },
    ]);

    expect(spots).toEqual([
      {
        name: "FirstLevel",
        badgeId: "primeira_manutencao",
        textureKey: "map_badge:primeira_manutencao",
        x: 8,
        y: 8,
        width: 18,
        height: 18,
      },
    ]);
  });

  it("skips a Badge object without a badge property", () => {
    const warn = jest.spyOn(console, "warn").mockImplementation(() => {});

    const spots = parseMapBadges([
      { objects: [tiledObject({ type: MAP_BADGE_TYPE })] },
    ]);

    expect(spots).toEqual([]);
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });

  it("ignores Image objects", () => {
    expect(parseMapBadges([{ objects: [tiledObject({})] }])).toEqual([]);
  });
});
