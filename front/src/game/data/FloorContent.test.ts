import { readFileSync } from "node:fs";
import { join } from "node:path";

import { parseFloorContent } from "./FloorContent";
import { LEVEL_REGISTRY } from "./LevelConfig";

function loadLevelFloors(levelId: string): unknown[] {
  const paths = LEVEL_REGISTRY[levelId]?.data.floorPuzzles;
  if (!paths) throw new Error(`${levelId} has no floor puzzles`);
  return paths.map((path) =>
    JSON.parse(
      readFileSync(join(__dirname, "../../../public/assets", path), "utf8"),
    ),
  );
}

type RawFloor = {
  terminal: string;
  poweredOffLines?: string[];
  repairClues?: string[];
  repairSolvedClues?: string[];
  variants: { answer: string; clues: string[]; solvedClues?: string[] }[];
};

function floor01() {
  const [raw] = loadLevelFloors("level_01");
  return raw as RawFloor;
}

describe("floor content", () => {
  it("level_01 files match the schema the game uses", () => {
    for (const raw of loadLevelFloors("level_01")) {
      expect(parseFloorContent(raw)).toEqual(
        expect.objectContaining({ ok: true }),
      );
    }
  });

  it("floor 1 has one variant per switch color", () => {
    const answers = floor01().variants.map((v) => v.answer);
    expect(answers.sort()).toEqual(["blue", "purple", "yellow"]);
  });

  it("accepts a floor without powered off lines", () => {
    const { poweredOffLines: _, ...raw } = floor01();
    expect(parseFloorContent(raw).ok).toBe(true);
  });

  it("rejects a line longer than the dialogue shows", () => {
    const raw = floor01();
    const result = parseFloorContent({
      ...raw,
      variants: [{ answer: "blue", clues: [`Maria: ${"a".repeat(145)}`] }],
    });
    expect(result.ok).toBe(false);
  });

  it("does not count the speaker toward the limit", () => {
    const raw = floor01();
    const result = parseFloorContent({
      ...raw,
      variants: [{ answer: "blue", clues: [`Maria: ${"a".repeat(144)}`] }],
    });
    expect(result.ok).toBe(true);
  });

  it("accepts a floor without repair or solved clues", () => {
    const {
      repairClues: _,
      repairSolvedClues: __,
      variants,
      ...raw
    } = floor01();
    const bare = variants.map(({ solvedClues: _, ...v }) => v);
    expect(parseFloorContent({ ...raw, variants: bare }).ok).toBe(true);
  });

  it.each([
    "repairClues",
    "repairSolvedClues",
  ])("rejects a line in %s longer than the dialogue shows", (field) => {
    const result = parseFloorContent({
      ...floor01(),
      [field]: [`Maria: ${"a".repeat(145)}`],
    });
    expect(result.ok).toBe(false);
  });

  it("rejects a solved clue longer than the dialogue shows", () => {
    const result = parseFloorContent({
      ...floor01(),
      variants: [
        {
          answer: "blue",
          clues: ["Maria: dica"],
          solvedClues: [`Maria: ${"a".repeat(145)}`],
        },
      ],
    });
    expect(result.ok).toBe(false);
  });

  it("rejects two variants with the same answer", () => {
    const raw = floor01();
    const blue = raw.variants.find((v) => v.answer === "blue");
    const result = parseFloorContent({
      ...raw,
      variants: [blue, blue],
    });
    expect(result.ok).toBe(false);
  });

  it("reports the issues instead of throwing", () => {
    const result = parseFloorContent({ ...floor01(), variants: [] });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some((e) => e.startsWith("variants"))).toBe(true);
    }
  });
});
