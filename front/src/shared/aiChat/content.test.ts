import { readFileSync } from "node:fs";
import { join } from "node:path";

import { LEVEL_REGISTRY } from "@/game/data/LevelConfig";
import {
  MAX_DIALOGUE_LENGTH,
  splitSpeakerLine,
} from "@/shared/dialogue/speakerLine";

import { type AiChatFiles, parseAiChat } from "./content";

function loadLevelChat(levelId: string): AiChatFiles {
  const paths = LEVEL_REGISTRY[levelId]?.data.aiChat;
  if (!paths) throw new Error(`${levelId} has no AI chat`);
  const read = (path: string) =>
    JSON.parse(
      readFileSync(join(__dirname, "../../../public/assets", path), "utf8"),
    );
  return {
    frame: read(paths.frame),
    chat: read(paths.chat),
    sources: read(paths.sources),
  };
}

describe("AI chat content", () => {
  it("the office files match the schema the panel uses", () => {
    const result = parseAiChat(loadLevelChat("office"));
    expect(result).toEqual(expect.objectContaining({ ok: true }));
  });

  it.each([
    "briefing",
    "debriefing",
  ] as const)("each %s line names its speaker and fits the dialogue bubble", (key) => {
    const result = parseAiChat(loadLevelChat("office"));
    if (!result.ok) throw new Error(result.errors.join("\n"));

    for (const line of result.content.chat[key]) {
      const { speaker, text } = splitSpeakerLine(line);
      expect(speaker).not.toBeNull();
      expect(text.length).toBeLessThanOrEqual(MAX_DIALOGUE_LENGTH);
    }
  });

  it("plays the office's debriefing video right after Rodrigo's TV news", () => {
    const video = LEVEL_REGISTRY.office.debriefingVideo;
    if (!video) throw new Error("The office has no debriefing video");
    const result = parseAiChat(loadLevelChat("office"));
    if (!result.ok) throw new Error(result.errors.join("\n"));
    const { debriefing } = result.content.chat;

    expect(debriefing[video.afterLine]).toContain("plantão na TV");
    // A line follows, or the video would only play after the call.
    expect(video.afterLine).toBeLessThan(debriefing.length - 1);
  });

  it("refuses a briefing line without a speaker", () => {
    const files = loadLevelChat("office");
    const chat = files.chat as Record<string, unknown>;
    const result = parseAiChat({
      ...files,
      chat: { ...chat, briefing: ["Sem nome de quem fala."] },
    });

    expect(result.ok).toBe(false);
  });

  it("reports the file of each issue instead of throwing", () => {
    const files = loadLevelChat("office");
    const result = parseAiChat({ ...files, chat: {} });

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors.every((e) => e.startsWith("chat: "))).toBe(true);
  });
});
