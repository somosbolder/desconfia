import { z } from "zod";

import {
  type RepairSources,
  sourcesSchema,
  verificationContentSchema,
} from "../repairs/content";

// Conversation with the AI that the office computer opens before a level.
// The lines live in public/assets/data/levels/<level>/chat.json. The sources
// and the AI's answer come from the level's repair files, so the
// verification terminal questions the same answer the player read here.

export const aiChatContentSchema = z.object({
  speakers: z.object({ player: z.string(), ai: z.string() }),
  /** Screen before the conversation: who the player is and the mission. */
  intro: z.object({
    label: z.string(),
    title: z.string(),
    playerBio: z.string(),
    missionLabel: z.string(),
    mission: z.string(),
    missionDetail: z.string(),
    note: z.string(),
    start: z.string(),
  }),
  /** Labels of the avatar lights, one per repair terminal. */
  modules: z.object({
    prompt: z.string(),
    grounding: z.string(),
    verification: z.string(),
  }),
  sourcesTitle: z.string(),
  chatTitle: z.string(),
  chatSubtitle: z.string(),
  request: z.string(),
  answerIntro: z.string(),
  doubt: z.string(),
  admission: z.array(z.string()).min(1),
  labels: z.object({
    send: z.string(),
    doubt: z.string(),
    readHint: z.string(),
    enter: z.string(),
  }),
});

export type AiChatContent = z.infer<typeof aiChatContentSchema>;

export interface AiChatBundle {
  chat: AiChatContent;
  sources: RepairSources;
  /** The AI's answer, one sentence per verification segment. */
  answer: string[];
}

export type AiChatFiles = Record<"chat" | "sources" | "verification", unknown>;

/**
 * Validates the raw JSON of the conversation and of the repair files it
 * borrows from. Returns the issues instead of throwing, so a broken file
 * leaves the computer usable without the conversation.
 */
export function parseAiChat(
  raw: AiChatFiles,
): { ok: true; content: AiChatBundle } | { ok: false; errors: string[] } {
  const results = {
    chat: aiChatContentSchema.safeParse(raw.chat),
    sources: sourcesSchema.safeParse(raw.sources),
    verification: verificationContentSchema.safeParse(raw.verification),
  };

  const errors = Object.entries(results).flatMap(([file, result]) =>
    result.success
      ? []
      : result.error.issues.map(
          (issue) => `${file}: ${issue.path.join(".")} ${issue.message}`,
        ),
  );

  if (
    errors.length > 0 ||
    !results.chat.success ||
    !results.sources.success ||
    !results.verification.success
  ) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    content: {
      chat: results.chat.data,
      sources: results.sources.data.sources,
      answer: results.verification.data.segments.map((s) => s.text),
    },
  };
}
