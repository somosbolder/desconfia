import { readFileSync } from "node:fs";
import { join } from "node:path";

import { LEVEL_REGISTRY } from "@/game/data/LevelConfig";

import { type AiChatFiles, parseAiChat } from "./content";

function loadLevelChat(levelId: string): AiChatFiles {
  const paths = LEVEL_REGISTRY[levelId]?.data.aiChat;
  if (!paths) throw new Error(`${levelId} has no AI chat`);
  const read = (path: string) =>
    JSON.parse(
      readFileSync(join(__dirname, "../../../public/assets", path), "utf8"),
    );
  return {
    chat: read(paths.chat),
    sources: read(paths.sources),
    verification: read(paths.verification),
  };
}

describe("AI chat content", () => {
  it("the office files match the schema the panel uses", () => {
    const result = parseAiChat(loadLevelChat("office"));
    expect(result).toEqual(expect.objectContaining({ ok: true }));
  });

  it("the answer is the text of the verification segments, in order", () => {
    const files = loadLevelChat("office");
    const result = parseAiChat(files);
    if (!result.ok) throw new Error(result.errors.join("\n"));

    const segments = (files.verification as { segments: { text: string }[] })
      .segments;
    expect(result.content.answer).toEqual(segments.map((s) => s.text));
  });

  it("reports the file of each issue instead of throwing", () => {
    const files = loadLevelChat("office");
    const result = parseAiChat({ ...files, chat: {} });

    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors.every((e) => e.startsWith("chat: "))).toBe(true);
  });
});
