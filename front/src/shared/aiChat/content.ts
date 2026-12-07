import { z } from "zod";

import { type RepairSources, sourcesSchema } from "../repairs/content";
import {
  type TerminalFrame,
  terminalFrameSchema,
  terminalHelpSchema,
} from "../terminal/content";

// The office around a level: Rodrigo's briefing, the Sof-IA terminal the
// computer opens, and Rodrigo's call once Marli is back from the level. The lines and Sof-IA's draft live in
// public/assets/data/levels/<level>/chat.json. The draft repeats the
// verification segments, as the archive verifies this same answer. The
// terminal reads the frame and the sources the repairs read, set in
// LevelConfig.

/** A line written as "Speaker: text". */
const speakerLineSchema = z
  .string()
  .regex(/^[^:]+: .+$/, "starts with the speaker's name and a colon");

export const aiChatContentSchema = z.object({
  /**
   * Rodrigo and Marli talk in the office before the computer, once per run.
   * Only the chat of the first level the computer leads to has it. The
   * "Histórico da missão" panel lists the same lines.
   */
  briefing: z.array(speakerLineSchema).min(1).optional(),
  /**
   * Rodrigo calls again once Marli is back from the level, once per run.
   * Without it, no call plays on the way back.
   */
  debriefing: z.array(speakerLineSchema).min(1).optional(),
  /** Name of the terminal: its label for screen readers, and the header. */
  terminal: z.object({ label: z.string(), subtitle: z.string() }),
  help: terminalHelpSchema,
  /** News alert at the top of the conversation, above the mission card. */
  news: z.object({
    label: z.string(),
    title: z.string(),
    text: z.string(),
  }),
  /** Card the conversation opens on. Its button starts the chat. */
  mission: z.object({
    label: z.string(),
    title: z.string(),
    detail: z.string(),
    start: z.string(),
    started: z.string(),
  }),
  request: z.string(),
  answerIntro: z.string(),
  draftTitle: z.string(),
  /** Sof-IA's flawed first answer, one paragraph per line. */
  draft: z.array(z.string()).min(1),
  doubt: z.string(),
  admission: z.array(z.string()).min(1),
  /** Card that closes the chat. Its button leads to the level. */
  analysis: z.object({
    label: z.string(),
    title: z.string(),
    enter: z.string(),
  }),
  /** The player's replies, offered in the bottom bar. */
  labels: z.object({ send: z.string(), doubt: z.string() }),
  /** Bottom bar text at the steps without a reply to send. */
  hints: z.object({
    mission: z.string(),
    answer: z.string(),
    analysis: z.string(),
  }),
});

export type AiChatContent = z.infer<typeof aiChatContentSchema>;

export interface AiChatBundle {
  frame: TerminalFrame;
  chat: AiChatContent;
  sources: RepairSources;
  /**
   * Lines the "Histórico da missão" panel lists. Without it, the chat's
   * `briefing`.
   */
  history?: readonly string[];
}

/** The raw JSON of the three files a conversation reads. */
export type AiChatFiles = Record<"frame" | "chat" | "sources", unknown>;

/**
 * Validates the raw JSON of the conversation and of its sources. Returns
 * the issues instead of throwing, so a broken file leaves the computer
 * usable without the conversation.
 */
export function parseAiChat(
  raw: AiChatFiles,
): { ok: true; content: AiChatBundle } | { ok: false; errors: string[] } {
  const results = {
    frame: terminalFrameSchema.safeParse(raw.frame),
    chat: aiChatContentSchema.safeParse(raw.chat),
    sources: sourcesSchema.safeParse(raw.sources),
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
    !results.frame.success ||
    !results.chat.success ||
    !results.sources.success
  ) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    content: {
      frame: results.frame.data,
      chat: results.chat.data,
      sources: results.sources.data.sources,
    },
  };
}
