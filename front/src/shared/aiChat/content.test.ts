import { readFileSync } from "node:fs";
import { join } from "node:path";

import { LEVEL_REGISTRY } from "@/game/data/LevelConfig";
import { MAX_DIALOGUE_LENGTH } from "@/shared/dialogue/speakerLine";

import { type AiChatBundle, type AiChatFiles, parseAiChat } from "./content";

/** Levels the office computer leads to, each with its own conversation. */
const TARGETS = Object.keys(LEVEL_REGISTRY.office?.data.aiChat ?? {});

/** The files of the office conversation that leads to `targetLevelId`. */
function loadOfficeChat(targetLevelId: string): AiChatFiles {
  const paths = LEVEL_REGISTRY.office?.data.aiChat?.[targetLevelId];
  if (!paths) throw new Error(`The office has no AI chat for ${targetLevelId}`);
  const read = (path: string) =>
    JSON.parse(
      readFileSync(join(__dirname, "../../../public/assets", path), "utf8"),
    );
  return {
    frame: read(paths.frame),
    chat: read(paths.chat),
    sources: read(paths.sources),
    ...(paths.calls && { calls: read(paths.calls) }),
  };
}

function parsedOfficeChat(targetLevelId: string): AiChatBundle {
  const result = parseAiChat(loadOfficeChat(targetLevelId));
  if (!result.ok) throw new Error(result.errors.join("\n"));
  return result.content;
}

describe("AI chat content", () => {
  it("the computer leads to level_01, then level_02", () => {
    expect(TARGETS).toEqual(["level_01", "level_02"]);
    expect(LEVEL_REGISTRY.level_01.nextLevelId).toBe("level_02");
  });

  it.each(
    TARGETS,
  )("the office files for %s match the schema the panel uses", (target) => {
    const result = parseAiChat(loadOfficeChat(target));
    expect(result).toEqual(expect.objectContaining({ ok: true }));
  });

  it("level_01 holds both of Rodrigo's calls, and level_02 only the debriefing", () => {
    expect(parsedOfficeChat("level_01").chat.briefing).toBeDefined();
    expect(parsedOfficeChat("level_01").chat.debriefing).toBeDefined();
    expect(parsedOfficeChat("level_02").chat.briefing).toBeUndefined();
    expect(parsedOfficeChat("level_02").chat.debriefing).toBeDefined();
  });

  it("level_02's debriefing repeats no line of its farewell nor of level_01's calls", () => {
    const floors = LEVEL_REGISTRY.level_02?.data.floorPuzzles ?? [];
    const lastFloor = JSON.parse(
      readFileSync(
        join(__dirname, "../../../public/assets", floors.at(-1) ?? ""),
        "utf8",
      ),
    ) as { outro?: { text: string }[] };
    const level01 = parsedOfficeChat("level_01").chat;
    const elsewhere = new Set(
      [
        ...(lastFloor.outro ?? []),
        ...(level01.briefing ?? []),
        ...(level01.debriefing ?? []),
      ].map((line) => line.text),
    );
    const debriefing = parsedOfficeChat("level_02").chat.debriefing ?? [];
    expect(debriefing.length).toBeGreaterThan(0);
    expect(lastFloor.outro?.length).toBeGreaterThan(0);
    expect(
      debriefing.filter((line) => elsewhere.has(line.text)).map((l) => l.text),
    ).toEqual([]);
  });

  it("the level_02 conversation and its terminal are the second mission", () => {
    const { chat, frame } = parsedOfficeChat("level_02");
    expect(chat.mission.label).toBe("Missão 2");
    expect(frame.missionPrefix).toBe("Missão 2:");
  });

  it.each(
    TARGETS.flatMap((target) =>
      (["briefing", "debriefing"] as const).map((key) => [target, key]),
    ),
  )("each %s %s line names its speaker and fits the dialogue bubble", (target, key) => {
    for (const line of parsedOfficeChat(target).chat[key] ?? []) {
      expect(line.speaker).not.toBeNull();
      expect(line.text.length).toBeLessThanOrEqual(MAX_DIALOGUE_LENGTH);
    }
  });

  it("plays level_01's debriefing video right after Rodrigo's TV news", () => {
    const video = LEVEL_REGISTRY.level_01.debriefingVideo;
    if (!video) throw new Error("level_01 has no debriefing video");
    const debriefing = parsedOfficeChat("level_01").chat.debriefing ?? [];

    expect(debriefing[video.afterLine]?.text).toContain("plantão na TV");
    // A line follows, or the video would only play after the call.
    expect(video.afterLine).toBeLessThan(debriefing.length - 1);
  });

  it("refuses a call line given as text, without a speaker", () => {
    const files = loadOfficeChat("level_01");
    const result = parseAiChat({
      ...files,
      calls: { briefing: ["Sem nome de quem fala."] },
    });

    expect(result.ok).toBe(false);
  });

  it("reports the file of each issue instead of throwing", () => {
    const files = loadOfficeChat("level_01");
    const result = parseAiChat({ ...files, chat: {} });

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors.every((e) => e.startsWith("chat: "))).toBe(true);
  });

  it("a level without calls parses with no briefing or debriefing", () => {
    const files = loadOfficeChat("level_02");
    const result = parseAiChat({ ...files, calls: undefined });

    expect(result.ok).toBe(true);
  });
});
