import type * as Phaser from "phaser";
import {
  MAP_IMAGE_TYPE,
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
