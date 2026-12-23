import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { floorOf, parseTokenSpots, tokensUpTo } from "../systems/aiTokens";
import { readBossPatterns } from "../systems/boss";
import {
  chipTexture,
  switchColor,
  switchSheet,
  unclaimedFloorObjects,
} from "../systems/floorPuzzle";
import {
  floorRubric,
  hasChallenge,
  parseFloorContent,
  variantAnswers,
} from "./FloorContent";
import { LEVEL_ASSETS, LEVEL_REGISTRY } from "./LevelConfig";

function loadLevelFloors(levelId: string): unknown[] {
  const paths = LEVEL_REGISTRY[levelId]?.data.floorPuzzles;
  if (!paths) throw new Error(`${levelId} has no floor puzzles`);
  return paths.map((path) =>
    JSON.parse(
      readFileSync(join(__dirname, "../../../public/assets", path), "utf8"),
    ),
  );
}

/** A line as a floor file writes it. */
type RawLine = { speaker: string; mood: string; text: string };

/** A line of Marli's, for the tests that only need one of a given length. */
function marliLine(text: string): RawLine {
  return { speaker: "marli", mood: "neutral_calm", text };
}

type RawFloor = {
  terminal: string;
  rubric: {
    name: string;
    description: string;
    challengeQuarters?: number;
    repairQuarters: number;
  };
  intro?: RawLine[];
  outro?: RawLine[];
  poweredOffLines?: RawLine[];
  carryingPortalLines?: RawLine[];
  lockedPortalLines?: RawLine[];
  tokenCost?: number;
  tokenPortalLines?: RawLine[];
  repairClues?: RawLine[];
  repairSolvedClues?: RawLine[];
  variants: {
    answer: string | string[];
    clues: RawLine[];
    solvedClues?: RawLine[];
  }[];
};

const LINE_KEYS = [
  "intro",
  "outro",
  "poweredOffLines",
  "carryingPortalLines",
  "lockedPortalLines",
  "tokenPortalLines",
  "repairClues",
  "repairSolvedClues",
  "clues",
  "solvedClues",
] as const;

type RawLines = Partial<Record<(typeof LINE_KEYS)[number], RawLine[]>> & {
  variants?: { clues: RawLine[]; solvedClues?: RawLine[] }[];
};

/** Every dialogue line of a floor file, in the floor and in its variants. */
function floorLines(raw: RawLines): RawLine[] {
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
  id?: number;
  name?: string;
  type: string;
  x?: number;
  y?: number;
  properties?: { name: string; value: unknown }[];
};

function mapLayers(levelId: string) {
  const path = LEVEL_REGISTRY[levelId]?.map.json ?? "";
  const map = JSON.parse(
    readFileSync(join(__dirname, "../../../public/assets", path), "utf8"),
  ) as { layers: { name: string; objects?: TiledObject[] }[] };
  return map.layers;
}

function mapObjects(levelId: string): TiledObject[] {
  return mapLayers(levelId).flatMap((layer) => layer.objects ?? []);
}

/**
 * Each floor's line in map px, as the game finds it: the first tile edge at
 * or below a portal of that floor.
 */
function mapFloorLines(levelId: string, tileSize = 16) {
  const lines = new Map<number, number>();
  for (const obj of mapObjects(levelId)) {
    const floor = obj.properties?.find((p) => p.name === "floor")?.value;
    if (obj.type !== "Portal" || typeof floor !== "number") continue;
    const floorY = Math.ceil((obj.y ?? 0) / tileSize) * tileSize;
    if (!lines.has(floor)) lines.set(floor, floorY);
  }
  return [...lines].map(([floor, floorY]) => ({ floor, floorY }));
}

/** The mark of a charger or chip. A charger with none holds the fixed terminal. */
function optionalMark(obj: TiledObject): string | undefined {
  const mark = obj.properties?.find((p) => p.name === "mark")?.value;
  return typeof mark === "string" && mark !== "" ? mark : undefined;
}

/**
 * What each switch, charger or chip of the level's map answers to, keyed by the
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
          : obj.type === "Chip"
            ? optionalMark(obj)
            : undefined;
    if (!answer) continue;
    const terminal = String(prop(obj, "placeholder_id"));
    answers.set(terminal, [...(answers.get(terminal) ?? []), answer]);
  }
  return answers;
}

describe("floor content", () => {
  it.each([
    "level_01",
    "level_02",
  ])("%s files match the schema the game uses", (levelId) => {
    for (const raw of loadLevelFloors(levelId)) {
      expect(parseFloorContent(raw)).toEqual(
        expect.objectContaining({ ok: true }),
      );
    }
  });

  it.each([
    "level_01",
    "level_02",
  ])("%s lines are spoken by Sof-IA or Marli", (levelId) => {
    for (const raw of loadLevelFloors(levelId)) {
      for (const line of floorLines(raw as RawLines)) {
        expect(["sofia", "marli"]).toContain(line.speaker);
      }
    }
  });

  it("level_01's intro opens floor 1, and its outro closes floor 4", () => {
    expect(floor01().intro?.length).toBeGreaterThan(0);
    expect(floor04().outro?.length).toBeGreaterThan(0);
    for (const raw of [floor02(), floor03(), floor04()]) {
      expect(raw.intro).toBeUndefined();
    }
    for (const raw of [floor01(), floor02(), floor03()]) {
      expect(raw.outro).toBeUndefined();
    }
  });

  it("level_02's intro opens floor 1, and its outro closes floor 4", () => {
    const [one, , , four] = loadLevelFloors("level_02") as RawFloor[];
    expect(one?.intro?.length).toBeGreaterThan(0);
    expect(four?.outro?.length).toBeGreaterThan(0);
  });

  it("level_02 repeats no line of level_01", () => {
    const texts = (levelId: string) =>
      loadLevelFloors(levelId).flatMap((raw) =>
        floorLines(raw as RawLines).map((line) => line.text),
      );
    const fase1 = new Set(texts("level_01"));
    expect(texts("level_02").filter((text) => fase1.has(text))).toEqual([]);
  });

  it("gives Marli a line on each repair of floors 2 to 4 that she reacts to", () => {
    for (const raw of [floor02(), floor03(), floor04()]) {
      expect(
        raw.repairSolvedClues?.some((line) => line.speaker === "marli"),
      ).toBe(true);
    }
  });

  it("a line with no speaker, or an unknown mood, disables the floor", () => {
    const raw = floor01();
    const asText = parseFloorContent({
      ...raw,
      poweredOffLines: ["Sof-IA: Meu terminal está sem energia."],
    });
    expect(asText.ok).toBe(false);
    const unknownMood = parseFloorContent({
      ...raw,
      poweredOffLines: [{ speaker: "sofia", mood: "unimpressed", text: "Oi." }],
    });
    expect(unknownMood.ok).toBe(false);
  });

  it("floor 1 has one variant per switch color", () => {
    const answers = floor01().variants.map((v) => v.answer);
    expect(answers.sort()).toEqual(["blue", "red", "yellow"]);
  });

  it("floor 2 has one variant per charger mark", () => {
    const answers = floor02().variants.map((v) => v.answer);
    expect(answers.sort()).toEqual(["folder", "globe"]);
  });

  it("floor 3 has one variant per chip kind", () => {
    const answers = floor03().variants.map((v) => v.answer);
    expect(answers.sort()).toEqual(["calculator", "clock", "code"]);
  });

  it("level_02 floor 1 has one variant per charger mark", () => {
    const [raw] = loadLevelFloors("level_02") as RawFloor[];
    const answers = raw?.variants.map((v) => v.answer) ?? [];
    expect(answers.sort()).toEqual(["funnel", "paperclip"]);
  });

  it("level_02 floor 1 names its own terminal, not a Fase 1 one", () => {
    const [raw] = loadLevelFloors("level_02");
    for (const line of floorLines(raw as RawLines)) {
      expect(line.text).not.toMatch(
        /terminal de (Instrução|Evidência|Verificação)/,
      );
    }
  });

  it("floor 3 says why the portal refuses a chip, and what it says when off", () => {
    const raw = floor03();
    expect(raw.carryingPortalLines?.length).toBeGreaterThan(0);
    expect(raw.lockedPortalLines?.length).toBeGreaterThan(0);
    expect(raw.poweredOffLines?.length).toBeGreaterThan(0);
  });

  it.each([
    "level_01",
    "level_02",
  ])("%s: every variant matches a switch, charger or chip of its terminal on the map", (levelId) => {
    const onMap = answersOnMap(levelId);
    for (const raw of loadLevelFloors(levelId)) {
      const floor = raw as Partial<RawFloor> & { terminal: string };
      if (!floor.variants) continue;
      // A switch can be right in more than one variant, when they list colors.
      const answers = [...new Set(floor.variants.flatMap(variantAnswers))];
      expect([...(onMap.get(floor.terminal) ?? [])].sort()).toEqual(
        answers.sort(),
      );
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
      variants: [{ answer: "blue", clues: [marliLine("a".repeat(145))] }],
    });
    expect(result.ok).toBe(false);
  });

  it("counts only the text toward the limit, at 144 characters", () => {
    const raw = floor01();
    const result = parseFloorContent({
      ...raw,
      variants: [{ answer: "blue", clues: [marliLine("a".repeat(144))] }],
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
    "tokenPortalLines",
  ])("rejects a line in %s longer than the dialogue shows", (field) => {
    const result = parseFloorContent({
      ...floor01(),
      [field]: [marliLine("a".repeat(145))],
    });
    expect(result.ok).toBe(false);
  });

  it("rejects a solved clue longer than the dialogue shows", () => {
    const result = parseFloorContent({
      ...floor01(),
      variants: [
        {
          answer: "blue",
          clues: [marliLine("dica")],
          solvedClues: [marliLine("a".repeat(145))],
        },
      ],
    });
    expect(result.ok).toBe(false);
  });

  it("takes solved clues on the floor only when it has no variants", () => {
    const solvedClues = [marliLine("ligado")];
    expect(parseFloorContent({ ...floor04(), solvedClues }).ok).toBe(true);
    expect(parseFloorContent({ ...floor01(), solvedClues }).ok).toBe(false);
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

  it("floor 4 has no challenge, only one switch that powers its terminal on", () => {
    const result = parseFloorContent(floor04());
    if (!result.ok) throw new Error(result.errors.join("\n"));
    expect(result.content.floor).toBe(4);
    expect(hasChallenge(result.content)).toBe(false);
    expect(hasChallenge(parseFloorOk(floor01()))).toBe(true);
    const terminal = floor04().terminal;
    const switches = mapObjects("level_01").filter(
      (obj) =>
        obj.type === "Switch" &&
        obj.properties?.some(
          (p) => p.name === "placeholder_id" && p.value === terminal,
        ),
    );
    expect(switches).toHaveLength(1);
  });

  it("floor 4 costs 3 AI tokens, and Sof-IA says so before she spends them", () => {
    const four = floor04();
    expect(parseFloorOk(four).tokenCost).toBe(3);
    expect(four.clues.at(-1)?.speaker).toBe("sofia");
    expect(four.clues.at(-1)?.text).toMatch(/\b3\b.*tokens/);
  });

  it("floor 3 says why its portal up asks for the tokens of floor 4, in Sof-IA's and Marli's words", () => {
    const lines = floor03().tokenPortalLines ?? [];
    expect(lines.length).toBeGreaterThan(0);
    expect(lines[0]?.speaker).toBe("sofia");
    expect(lines.some((line) => line.speaker === "marli")).toBe(true);
    expect(lines.some((line) => /\b3\b/.test(line.text))).toBe(true);
  });

  it("rejects a token cost that is not a positive whole number", () => {
    for (const tokenCost of [0, -1, 1.5]) {
      expect(parseFloorContent({ ...floor04(), tokenCost }).ok).toBe(false);
    }
  });

  it("level_02 floor 4 costs 3 AI tokens, and floor 3 says why", () => {
    const [, , three, four] = loadLevelFloors("level_02") as RawFloor[];
    expect(parseFloorOk(four).tokenCost).toBe(3);
    const lines = three.tokenPortalLines ?? [];
    for (const line of lines) expect(line.speaker).toBe("sofia");
    expect(lines.some((line) => /\b3\b/.test(line.text))).toBe(true);
  });

  it("level_02 floor 4 has a boss whose switches, lasers, respawn point and paths are on the map", () => {
    const [, , , four] = loadLevelFloors("level_02");
    const boss = parseFloorOk(four).boss;
    if (!boss) throw new Error("level_02 floor 4 has no boss");
    const objects = mapObjects("level_02");
    const named = (name: string, type: string) =>
      objects.find((obj) => obj.name === name && obj.type === type);

    const point = named(boss.respawnPoint, "RespawnPoint");
    expect(point).toBeDefined();
    for (const entry of boss.switches) {
      expect(named(entry.switch, "Switch")).toBeDefined();
      // A shot that hits Marli sends her where the boss's touch does.
      const laser = named(entry.laser, "Laser");
      const respawn = laser?.properties?.find((p) => p.name === "respawnPoint");
      expect(respawn?.value).toBe(point?.id);
    }
    const patterns = readBossPatterns(mapLayers("level_02"), 1);
    expect(patterns.map((pattern) => pattern.name)).toEqual([
      "BossPathPattern1",
      "BossPathPattern2",
      "BossPathPattern3",
    ]);
  });

  it("rejects a boss on a floor with variants", () => {
    const boss = {
      switches: [{ switch: "SW_5", laser: "LZ_8" }],
      respawnPoint: "RP_4",
    };
    expect(parseFloorContent({ ...floor01(), boss }).ok).toBe(false);
    expect(parseFloorContent({ ...floor04(), boss }).ok).toBe(true);
  });

  it.each([
    ["level_01", 2],
    ["level_02", 2],
  ])("%s's map has %i AI tokens on each of floors 1 to 3", (levelId, each) => {
    const lines = mapFloorLines(levelId);
    const spots = parseTokenSpots([{ objects: mapObjects(levelId) }], 1);
    const perFloor = new Map<number | undefined, number>();
    for (const spot of spots) {
      const floor = floorOf(spot.y, lines);
      perFloor.set(floor, (perFloor.get(floor) ?? 0) + 1);
    }
    expect(Object.fromEntries(perFloor)).toEqual({ 1: each, 2: each, 3: each });
    expect(new Set(spots.map((spot) => spot.name)).size).toBe(spots.length);
  });

  it.each([
    "level_01",
    "level_02",
  ])("%s puts enough AI tokens below each floor to pay its terminal", (levelId) => {
    const lines = mapFloorLines(levelId);
    const spots = parseTokenSpots([{ objects: mapObjects(levelId) }], 1);
    for (const raw of loadLevelFloors(levelId)) {
      const content = parseFloorOk(raw);
      if (content.tokenCost === undefined) continue;
      expect(
        tokensUpTo(spots, lines, content.floor - 1),
      ).toBeGreaterThanOrEqual(content.tokenCost);
    }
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
      parseFloorContent({ ...bare, clues: [marliLine("oi")], variants }).ok,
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

describe("answers that list switch colors", () => {
  const variant = (answer: unknown) => ({
    answer,
    clues: [{ speaker: "sofia", mood: "neutral_calm", text: "oi" }],
  });

  it("reads a single answer as a list of one", () => {
    expect(variantAnswers({ answer: "blue" })).toEqual(["blue"]);
    expect(variantAnswers({ answer: ["blue", "yellow"] })).toEqual([
      "blue",
      "yellow",
    ]);
  });

  it("takes a list of two or more different colors", () => {
    const raw = { ...floor01(), variants: [variant(["blue", "yellow"])] };
    expect(parseFloorContent(raw).ok).toBe(true);
    expect(
      parseFloorContent({ ...raw, variants: [variant(["blue"])] }).ok,
    ).toBe(false);
    expect(
      parseFloorContent({ ...raw, variants: [variant(["blue", "blue"])] }).ok,
    ).toBe(false);
  });

  it("rejects two variants that list the same colors in another order", () => {
    const raw = {
      ...floor01(),
      variants: [variant(["blue", "yellow"]), variant(["yellow", "blue"])],
    };
    expect(parseFloorContent(raw).ok).toBe(false);
  });
});

describe("level_02 floor 2", () => {
  function floor(): RawFloor {
    const [, raw] = loadLevelFloors("level_02");
    return raw as RawFloor;
  }

  it("matches the schema, with Sof-IA's and Marli's lines", () => {
    expect(parseFloorContent(floor()).ok).toBe(true);
    for (const line of floorLines(floor() as RawLines)) {
      expect(["sofia", "marli"]).toContain(line.speaker);
    }
  });

  it("asks for two switches, each color right in two of the three pairs", () => {
    const pairs = floor().variants.map((v) => variantAnswers(v));
    expect(pairs.every((pair) => pair.length === 2)).toBe(true);
    expect(new Set(pairs.map((pair) => [...pair].sort().join("+"))).size).toBe(
      3,
    );
    for (const color of ["blue", "red", "yellow"]) {
      expect(pairs.filter((pair) => pair.includes(color))).toHaveLength(2);
    }
  });

  it("lists colors only for a terminal with switches", () => {
    const terminal = floor().terminal;
    const types = new Set(
      mapObjects("level_02")
        .filter((obj) =>
          obj.properties?.some(
            (p) => p.name === "placeholder_id" && p.value === terminal,
          ),
        )
        .map((obj) => obj.type)
        .filter((type) => ["Switch", "Charger", "Chip"].includes(type)),
    );
    expect([...types]).toEqual(["Switch"]);
  });

  it("names its own terminal, not a Fase 1 one", () => {
    for (const line of floorLines(floor() as RawLines)) {
      expect(line.text).not.toMatch(
        /terminal de (Instrução|Evidência|Verificação)/,
      );
    }
  });
});

describe("level_02 floor 3", () => {
  function floor(): RawFloor {
    const [, , raw] = loadLevelFloors("level_02");
    return raw as RawFloor;
  }

  it("matches the schema, with Sof-IA's and Marli's lines", () => {
    expect(parseFloorContent(floor()).ok).toBe(true);
    for (const line of floorLines(floor() as RawLines)) {
      expect(["sofia", "marli"]).toContain(line.speaker);
    }
  });

  it("has one variant per model chip", () => {
    const answers = floor().variants.map((v) => v.answer);
    expect(answers.sort()).toEqual(["bolt", "bulb", "eye"]);
  });

  it("says why the portal refuses a chip, and what it says when off", () => {
    const raw = floor();
    expect(raw.carryingPortalLines?.length).toBeGreaterThan(0);
    expect(raw.lockedPortalLines?.length).toBeGreaterThan(0);
    expect(raw.poweredOffLines?.length).toBeGreaterThan(0);
  });

  it("scores token economy, 2 quarters for the chip and 5 for the repair", () => {
    const rubric = floorRubric(parseFloorOk(floor()));
    expect([
      rubric.name,
      rubric.challengeQuarters,
      rubric.repairQuarters,
    ]).toEqual(["Economia de tokens", 2, 5]);
    expect(rubric.description).toMatch(/^[^\n]+\.$/);
  });

  it("names its own terminal, not a Fase 1 one", () => {
    for (const line of floorLines(floor() as RawLines)) {
      expect(line.text).not.toMatch(
        /terminal de (Instrução|Evidência|Verificação)/,
      );
    }
  });
});

describe("level_02 floor 4", () => {
  function floor(): RawFloor & { clues: RawLine[]; solvedClues?: RawLine[] } {
    const [, , , raw] = loadLevelFloors("level_02");
    return raw as RawFloor & { clues: RawLine[]; solvedClues?: RawLine[] };
  }

  it("names the invader, its switches and lasers, three hits and 3 tokens before Sof-IA vanishes", () => {
    const text = floor()
      .clues.map((line) => line.text)
      .join(" ");
    expect(text).toMatch(/invasor/);
    expect(text).toMatch(/interruptores disparam os lasers/);
    expect(text).toMatch(/três acertos/);
    expect(text).toMatch(/\b3\b.*tokens/);
    expect(text).toMatch(/ordens falsas/);
  });

  it("ends the clues with Sof-IA saying she comes back once the invader falls", () => {
    const last = floor().clues.at(-1);
    expect(last?.speaker).toBe("sofia");
    expect(last?.text).toMatch(/Volto quando ele cair/);
  });

  it("waits for the invader's fall while off, without sending Marli to Sof-IA", () => {
    for (const line of floor().poweredOffLines ?? []) {
      expect(line.text).toMatch(/Supervisão/);
      expect(line.text).toMatch(/invasor cair/);
      expect(line.text).not.toMatch(/fale comigo/i);
    }
  });

  it("comments on the invader's fall once, when the terminal powers on", () => {
    const content = parseFloorOk(floor());
    expect(content.solvedClues?.[0]?.speaker).toBe("sofia");
    expect(content.solvedClues?.[0]?.text).toMatch(/invasor caiu/);
  });
});

describe("level_02 lines", () => {
  const floors = () => loadLevelFloors("level_02") as RawFloor[];

  it.each([
    [1, "Contexto", "Clareza"],
    [2, "Clareza", "Protocolo"],
    [3, "Protocolo", "Supervisão"],
    [4, "Supervisão", "Supervisão"],
  ])("floor %i names the terminal of %s when it is off or locked, and %s last", (floor, own, last) => {
    const raw = floors()[floor - 1];
    if (!raw) throw new Error(`level_02 has no floor ${floor}`);
    const objectLines = [
      ...(raw.poweredOffLines ?? []),
      ...(raw.carryingPortalLines ?? []),
      ...(raw.lockedPortalLines ?? []),
    ];
    for (const line of objectLines) {
      expect(line.text).toContain(`terminal de ${own}`);
    }
    expect(raw.repairSolvedClues?.at(-1)?.text).toContain(
      `terminal de ${last}`,
    );
  });

  it("gives Marli a line on each repair of floors 1 to 4", () => {
    for (const raw of floors()) {
      expect(
        raw.repairSolvedClues?.some((line) => line.speaker === "marli"),
      ).toBe(true);
    }
  });

  it("names the terminals of Fase 2 in Sof-IA's presentation", () => {
    const [one] = floors();
    const intro = (one?.intro ?? []).map((line) => line.text).join(" ");
    for (const terminal of ["Contexto", "Clareza", "Protocolo", "Supervisão"]) {
      expect(intro).toContain(terminal);
    }
  });
});

describe("switch sheets", () => {
  it.each([
    "level_01",
    "level_02",
  ])("%s: every switch on the map has both of its sheets loaded", (levelId) => {
    const loaded = new Map(
      (LEVEL_ASSETS[levelId]?.OTHERS ?? []).map((a) => [a.key, a.path]),
    );
    const switches = mapObjects(levelId).filter((obj) => obj.type === "Switch");
    expect(switches.length).toBeGreaterThan(0);
    const missing: string[] = [];
    for (const obj of switches) {
      const texture = obj.properties?.find((p) => p.name === "texture")?.value;
      for (const correct of [true, false]) {
        const sheet = switchSheet(switchColor(String(texture)), correct);
        const path = loaded.get(sheet);
        const onDisk =
          path !== undefined &&
          existsSync(join(__dirname, "../../../public/assets", path));
        if (!onDisk) missing.push(`${obj.name}: ${sheet}`);
      }
    }
    expect(missing).toEqual([]);
  });
});

describe("chip textures", () => {
  it.each([
    "level_01",
    "level_02",
  ])("%s: every chip on the map has its texture loaded", (levelId) => {
    const loaded = new Map(
      (LEVEL_ASSETS[levelId]?.OTHERS ?? []).map((a) => [a.key, a.path]),
    );
    const chips = mapObjects(levelId).filter((obj) => obj.type === "Chip");
    expect(chips.length).toBeGreaterThan(0);
    const missing: string[] = [];
    for (const obj of chips) {
      const texture = chipTexture(optionalMark(obj) ?? "");
      const path = loaded.get(texture);
      const onDisk =
        path !== undefined &&
        existsSync(join(__dirname, "../../../public/assets", path));
      if (!onDisk) missing.push(`${obj.name}: ${texture}`);
    }
    expect(missing).toEqual([]);
  });
});
