import { readFileSync } from "node:fs";
import { join } from "node:path";

import { switchColor, unclaimedFloorObjects } from "../systems/floorPuzzle";
import { PLAYER_NAME } from "../utils/DialogueSpeaker";
import { floorRubric, hasChallenge, parseFloorContent } from "./FloorContent";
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
  rubric: {
    name: string;
    description: string;
    challengeQuarters?: number;
    repairQuarters: number;
  };
  poweredOffLines?: string[];
  carryingPortalLines?: string[];
  lockedPortalLines?: string[];
  repairClues?: string[];
  repairSolvedClues?: string[];
  variants: { answer: string; clues: string[]; solvedClues?: string[] }[];
};

const LINE_KEYS = [
  "poweredOffLines",
  "carryingPortalLines",
  "lockedPortalLines",
  "repairClues",
  "repairSolvedClues",
  "clues",
] as const;

type RawLines = Partial<Record<(typeof LINE_KEYS)[number], string[]>> & {
  variants?: { clues: string[]; solvedClues?: string[] }[];
};

/** Every dialogue line of a floor file, in the floor and in its variants. */
function floorLines(raw: RawLines): string[] {
  return [
    ...LINE_KEYS.flatMap((key) => raw[key] ?? []),
    ...(raw.variants ?? []).flatMap((variant) => [
      ...variant.clues,
      ...(variant.solvedClues ?? []),
    ]),
  ];
}

function floor01() {
  const [raw] = loadLevelFloors("level_01");
  return raw as RawFloor;
}

function floor02() {
  const [, raw] = loadLevelFloors("level_01");
  return raw as RawFloor;
}

function floor03() {
  const [, , raw] = loadLevelFloors("level_01");
  return raw as RawFloor;
}

function floor04() {
  const [, , , raw] = loadLevelFloors("level_01");
  return raw as Omit<RawFloor, "variants"> & { floor: number; clues: string[] };
}

function parseFloorOk(raw: unknown) {
  const result = parseFloorContent(raw);
  if (!result.ok) throw new Error(result.errors.join("\n"));
  return result.content;
}

type TiledObject = {
  type: string;
  properties?: { name: string; value: unknown }[];
};

/** The mark of a charger or battery. A charger with none holds the fixed terminal. */
function optionalMark(obj: TiledObject): string | undefined {
  const mark = obj.properties?.find((p) => p.name === "mark")?.value;
  return typeof mark === "string" && mark !== "" ? mark : undefined;
}

/**
 * What each switch, charger or battery of the level's map answers to, keyed by the
 * terminal it powers: the switch color or the charger mark.
 */
function answersOnMap(levelId: string): Map<string, string[]> {
  const path = LEVEL_REGISTRY[levelId]?.map.json ?? "";
  const map = JSON.parse(
    readFileSync(join(__dirname, "../../../public/assets", path), "utf8"),
  ) as { layers: { objects?: TiledObject[] }[] };
  const prop = (obj: TiledObject, name: string) =>
    obj.properties?.find((p) => p.name === name)?.value;

  const answers = new Map<string, string[]>();
  for (const obj of map.layers.flatMap((layer) => layer.objects ?? [])) {
    const answer =
      obj.type === "Switch"
        ? switchColor(String(prop(obj, "texture")))
        : obj.type === "Charger"
          ? optionalMark(obj)
          : obj.type === "Battery"
            ? optionalMark(obj)
            : undefined;
    if (!answer) continue;
    const terminal = String(prop(obj, "placeholder_id"));
    answers.set(terminal, [...(answers.get(terminal) ?? []), answer]);
  }
  return answers;
}

describe("floor content", () => {
  it("level_01 files match the schema the game uses", () => {
    for (const raw of loadLevelFloors("level_01")) {
      expect(parseFloorContent(raw)).toEqual(
        expect.objectContaining({ ok: true }),
      );
    }
  });

  it("level_01 lines are Sof-IA's or Marli's", () => {
    // A misspelled name would show on the line and leave the bubble on Sof-IA.
    const speaker = new RegExp(`^(Sof-IA|${PLAYER_NAME}): `);
    for (const raw of loadLevelFloors("level_01")) {
      for (const line of floorLines(raw as RawLines)) {
        expect(line).toMatch(speaker);
      }
    }
  });

  it("floor 1 has one variant per switch color", () => {
    const answers = floor01().variants.map((v) => v.answer);
    expect(answers.sort()).toEqual(["blue", "purple", "yellow"]);
  });

  it("floor 2 has one variant per charger mark", () => {
    const answers = floor02().variants.map((v) => v.answer);
    expect(answers.sort()).toEqual(["folder", "globe"]);
  });

  it("floor 3 has one variant per battery kind", () => {
    const answers = floor03().variants.map((v) => v.answer);
    expect(answers.sort()).toEqual(["calculator", "clock", "code"]);
  });

  it("floor 3 says why the portal refuses a battery, and what it says when off", () => {
    const raw = floor03();
    expect(raw.carryingPortalLines?.length).toBeGreaterThan(0);
    expect(raw.lockedPortalLines?.length).toBeGreaterThan(0);
    expect(raw.poweredOffLines?.length).toBeGreaterThan(0);
  });

  it("every variant matches a switch, charger or battery of its terminal on the map", () => {
    const onMap = answersOnMap("level_01");
    for (const floor of [floor01(), floor02(), floor03()]) {
      const answers = floor.variants.map((v) => v.answer).sort();
      expect([...(onMap.get(floor.terminal) ?? [])].sort()).toEqual(answers);
    }
  });

  it("ties every floor object on the map to a floor terminal", () => {
    const path = LEVEL_REGISTRY.level_01?.map.json ?? "";
    const map = JSON.parse(
      readFileSync(join(__dirname, "../../../public/assets", path), "utf8"),
    ) as { layers: { objects?: (TiledObject & { name: string })[] }[] };
    const objects = map.layers.flatMap((layer) => layer.objects ?? []);
    const terminals = loadLevelFloors("level_01").map(
      (raw) => (raw as RawFloor).terminal,
    );
    expect(
      unclaimedFloorObjects(objects, terminals).map((obj) => obj.name),
    ).toEqual([]);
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

  it("accepts a floor without carrying portal lines", () => {
    const raw = floor01();
    expect(raw).not.toHaveProperty("carryingPortalLines");
    expect(parseFloorContent(raw).ok).toBe(true);
  });

  it.each([
    "repairClues",
    "repairSolvedClues",
    "carryingPortalLines",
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

  it("floor 4 has no challenge, only the clues that hand its mission out", () => {
    const result = parseFloorContent(floor04());
    if (!result.ok) throw new Error(result.errors.join("\n"));
    expect(result.content.floor).toBe(4);
    expect(hasChallenge(result.content)).toBe(false);
    expect(hasChallenge(parseFloorOk(floor01()))).toBe(true);
    expect(answersOnMap("level_01").get(floor04().terminal)).toBeUndefined();
  });

  it("weighs level_01 as the rubric, 20 quarters over the 4 floors", () => {
    const rubrics = loadLevelFloors("level_01").map((raw) =>
      floorRubric(parseFloorOk(raw)),
    );
    expect(
      rubrics.map((r) => [
        r.floorIndex,
        r.name,
        r.challengeQuarters,
        r.repairQuarters,
      ]),
    ).toEqual([
      [0, "Pedido à IA", 2, 2],
      [1, "Uso das fontes", 2, 3],
      [2, "Conferência da resposta", 2, 5],
      [3, "Decisão final", 0, 4],
    ]);
  });

  it("explains every level_01 rubric in one line", () => {
    for (const raw of loadLevelFloors("level_01")) {
      const { description } = floorRubric(parseFloorOk(raw));
      expect(description).toMatch(/^[^\n]+\.$/);
    }
  });

  it("scores a challenge only on a floor with variants", () => {
    const four = floor04();
    expect(
      parseFloorContent({
        ...four,
        rubric: { ...four.rubric, challengeQuarters: 2 },
      }).ok,
    ).toBe(false);

    const one = floor01();
    const { challengeQuarters: _, ...repairOnly } = one.rubric;
    expect(parseFloorContent({ ...one, rubric: repairOnly }).ok).toBe(false);
  });

  it("rejects a floor with both variants and clues, or with neither", () => {
    const { variants, ...bare } = floor01();
    expect(
      parseFloorContent({ ...bare, clues: ["Maria: oi"], variants }).ok,
    ).toBe(false);
    expect(parseFloorContent(bare).ok).toBe(false);
  });

  it("reports the issues instead of throwing", () => {
    const result = parseFloorContent({ ...floor01(), variants: [] });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.some((e) => e.startsWith("variants"))).toBe(true);
    }
  });
});
