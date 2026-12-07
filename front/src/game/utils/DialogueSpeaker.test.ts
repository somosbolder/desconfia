import { readFileSync } from "node:fs";
import { join } from "node:path";

import { LEVEL_REGISTRY } from "../data/LevelConfig";
import { isPlayerLine, PLAYER_NAME, prependSpeaker } from "./DialogueSpeaker";

// Same limit as DialoguePanel, which cuts longer lines.
const MAX_DIALOGUE_LENGTH = 144;

type RawNpcs = {
  npcs: Record<
    string,
    { name?: string; dialogues: { intro: string[]; outro?: string[] } }
  >;
};

function loadAsset(path: string): unknown {
  return JSON.parse(
    readFileSync(join(__dirname, "../../../public/assets", path), "utf8"),
  );
}

function levelNpcs(levelId: string): RawNpcs["npcs"][string][] {
  const paths = LEVEL_REGISTRY[levelId]?.data.npcs ?? [];
  return paths.flatMap((path) =>
    Object.values((loadAsset(path) as RawNpcs).npcs),
  );
}

describe("dialogue speaker", () => {
  it("gives the name to every line but Marli's", () => {
    expect(
      prependSpeaker("Maria", ["Oi.", "Marli: Oi, Maria.", "Tchau."]),
    ).toEqual(["Maria: Oi.", "Marli: Oi, Maria.", "Maria: Tchau."]);
  });

  it("tells Marli's lines by her name before the colon", () => {
    expect(isPlayerLine("Marli: Me dá uma luz.")).toBe(true);
    expect(isPlayerLine("Maria: Parabéns, Marli!")).toBe(false);
    expect(isPlayerLine("Marli, tudo certo?")).toBe(false);
  });

  it("level_01 NPC lines carry a speaker only when Marli says them", () => {
    const npcs = levelNpcs("level_01");
    expect(npcs.length).toBeGreaterThan(0);
    for (const { dialogues } of npcs) {
      for (const line of [...dialogues.intro, ...(dialogues.outro ?? [])]) {
        // A misspelled name, or "Maria: " on top of the one the game adds,
        // would show as text of Maria's line.
        if (/^\p{L}+: /u.test(line)) expect(isPlayerLine(line)).toBe(true);
      }
    }
  });

  it("level_01 NPC lines fit the dialogue", () => {
    for (const { name, dialogues } of levelNpcs("level_01")) {
      const lines = [...dialogues.intro, ...(dialogues.outro ?? [])];
      for (const line of prependSpeaker(name ?? "", lines)) {
        const content = line.slice(line.indexOf(": ") + 2);
        expect(content.length).toBeLessThanOrEqual(MAX_DIALOGUE_LENGTH);
      }
    }
  });

  it("names Marli as the Sof-IA terminals do", () => {
    const path = LEVEL_REGISTRY.office?.data.aiChat?.level_01?.frame ?? "";
    const frame = loadAsset(path) as { speakers: { player: string } };
    expect(frame.speakers.player).toBe(PLAYER_NAME);
  });
});
