import {
  clearOpenDoorway,
  doorwayBox,
  type StripLayout,
} from "./ElevatorDoors";

const COLORS: Record<string, readonly number[]> = {
  c: [10, 10, 10, 255], // casing
  r: [255, 0, 0, 255], // red light
  g: [0, 255, 0, 255], // green light
  d: [200, 200, 200, 255], // door
  i: [20, 30, 50, 255], // open cabin
};

const OFF = ["ccrccccc", "cddddddc", "cddddddc"];
const ON = ["ccgccccc", "cddddddc", "cddddddc"];
const HALF = ["ccgccccc", "cddiiddc", "cddiiddc"];
// Its doors hold a pixel that matches the cabin, away from the middle.
const STRAY = ["ccgccccc", "cidddddc", "cidiiddc"];
const OPEN = ["ccgccccc", "ciiiiiic", "ciiiiiic"];

/** A strip with one frame per entry. The second frame is the shut one. */
function strip(frames: string[][]): {
  data: Uint8ClampedArray;
  layout: StripLayout;
} {
  const frameWidth = frames[0][0].length;
  const height = frames[0].length;
  const width = frameWidth * frames.length;
  const data = new Uint8ClampedArray(width * height * 4);
  frames.forEach((rows, frame) => {
    rows.forEach((row, y) => {
      [...row].forEach((key, x) => {
        data.set(COLORS[key], (y * width + frame * frameWidth + x) * 4);
      });
    });
  });
  return {
    data,
    layout: {
      width,
      height,
      frameWidth,
      closedFrame: 1,
      openFrame: frames.length - 1,
    },
  };
}

/** The frame's rows, with "." for a transparent pixel and "#" otherwise. */
function alphaRows(
  data: Uint8ClampedArray,
  layout: StripLayout,
  frame: number,
): string[] {
  const rows: string[] = [];
  for (let y = 0; y < layout.height; y++) {
    let row = "";
    for (let x = 0; x < layout.frameWidth; x++) {
      const alpha =
        data[(y * layout.width + frame * layout.frameWidth + x) * 4 + 3];
      row += alpha === 0 ? "." : "#";
    }
    rows.push(row);
  }
  return rows;
}

const SOLID = ["########", "########", "########"];

describe("doorwayBox", () => {
  it("boxes the pixels that change between the shut and the open frame", () => {
    const { data, layout } = strip([OFF, ON, OPEN]);
    expect(doorwayBox(data, layout)).toEqual({
      left: 1,
      right: 6,
      top: 1,
      bottom: 2,
    });
  });

  it("is null when the doors never open", () => {
    const { data, layout } = strip([OFF, ON, ON]);
    expect(doorwayBox(data, layout)).toBeNull();
  });
});

describe("clearOpenDoorway", () => {
  it("keeps only the casing of the open frame", () => {
    const { data, layout } = strip([OFF, ON, HALF, STRAY, OPEN]);
    clearOpenDoorway(data, layout);
    expect(alphaRows(data, layout, 4)).toEqual([
      "########",
      "#......#",
      "#......#",
    ]);
  });

  it("leaves the shut frames and their light untouched", () => {
    const { data, layout } = strip([OFF, ON, HALF, STRAY, OPEN]);
    clearOpenDoorway(data, layout);
    expect(alphaRows(data, layout, 0)).toEqual(SOLID);
    expect(alphaRows(data, layout, 1)).toEqual(SOLID);
  });

  it("clears the middle gap of a half open frame", () => {
    const { data, layout } = strip([OFF, ON, HALF, STRAY, OPEN]);
    clearOpenDoorway(data, layout);
    expect(alphaRows(data, layout, 2)).toEqual([
      "########",
      "###..###",
      "###..###",
    ]);
  });

  it("keeps a door pixel that matches the cabin away from the gap", () => {
    const { data, layout } = strip([OFF, ON, HALF, STRAY, OPEN]);
    clearOpenDoorway(data, layout);
    expect(alphaRows(data, layout, 3)).toEqual([
      "########",
      "########",
      "###..###",
    ]);
  });

  it("changes only the alpha", () => {
    const { data, layout } = strip([OFF, ON, HALF, STRAY, OPEN]);
    const before = data.slice();
    clearOpenDoorway(data, layout);
    for (let i = 0; i < data.length; i++) {
      if (i % 4 !== 3) expect(data[i]).toBe(before[i]);
    }
  });

  it("clears nothing when the doors never open", () => {
    const { data, layout } = strip([OFF, ON, ON]);
    const before = data.slice();
    clearOpenDoorway(data, layout);
    expect(data).toEqual(before);
  });
});
