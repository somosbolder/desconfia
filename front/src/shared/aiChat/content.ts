import { z } from "zod";

import {
  type DialogueLine,
  dialogueLineSchema,
  MOODS,
  SPEAKERS,
} from "../dialogue/speakerLine";
import { type RepairSources, sourcesSchema } from "../repairs/content";
import {
  type TerminalFrame,
  terminalFrameSchema,
  terminalHelpSchema,
} from "../terminal/content";

// The office around a level: the Sof-IA terminal the computer opens, and
// Rodrigo's calls, the briefing before the level and the debriefing after it.
// The terminal's lines and Sof-IA's draft live in
// public/assets/data/levels/<level>/chat.json. Rodrigo's calls live in its
// calls.json. The draft repeats the verification segments, as the archive
// verifies this same answer. The terminal reads the frame and the sources the
// repairs read, set in LevelConfig.

export const aiChatContentSchema = z.object({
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
  /** The player's request, which Marli sends to Sof-IA. */
  request: dialogueLineSchema,
  answerIntro: dialogueLineSchema,
  draftTitle: z.string(),
  /** Sof-IA's flawed first answer, one paragraph per line, in one mood. */
  draft: z.object({
    speaker: z.enum(SPEAKERS),
    mood: z.enum(MOODS),
    paragraphs: z.array(z.string().min(1)).min(1),
  }),
  /** Marli's doubt about the answer. */
  doubt: dialogueLineSchema,
  admission: z.array(dialogueLineSchema).min(1),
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

/** Rodrigo's calls around a level, in the level's calls.json. */
export const callsContentSchema = z.object({
  /**
   * Rodrigo and Marli talk in the office before the computer, once per run.
   * Only the calls of the first level the computer leads to have it. The
   * "Histórico da missão" panel lists the same lines.
   */
  briefing: z.array(dialogueLineSchema).min(1).optional(),
  /**
   * Rodrigo calls again once Marli is back from the level, once per run.
   * Without it, no call plays on the way back.
   */
  debriefing: z.array(dialogueLineSchema).min(1).optional(),
});

export type CallsContent = z.infer<typeof callsContentSchema>;

export interface AiChatBundle {
  frame: TerminalFrame;
  /** The conversation, with the calls of its level merged in. */
  chat: AiChatContent & Pick<CallsContent, "briefing" | "debriefing">;
  sources: RepairSources;
  /**
   * Lines the "Histórico da missão" panel lists. Without it, the chat's
   * `briefing`.
   */
  history?: readonly DialogueLine[];
}

/** The raw JSON of the files a conversation reads. */
export type AiChatFiles = Record<"frame" | "chat" | "sources", unknown> & {
  /** Rodrigo's calls. A level the computer leads to may have none. */
  calls?: unknown;
};

/**
 * Validates the raw JSON of the conversation, its calls and its sources.
 * Returns the issues instead of throwing, so a broken file leaves the
 * computer usable without the conversation.
 */
export function parseAiChat(
  raw: AiChatFiles,
): { ok: true; content: AiChatBundle } | { ok: false; errors: string[] } {
  const results = {
    frame: terminalFrameSchema.safeParse(raw.frame),
    chat: aiChatContentSchema.safeParse(raw.chat),
    sources: sourcesSchema.safeParse(raw.sources),
    calls:
      raw.calls === undefined
        ? { success: true as const, data: {} as CallsContent }
        : callsContentSchema.safeParse(raw.calls),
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
    !results.sources.success ||
    !results.calls.success
  ) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    content: {
      frame: results.frame.data,
      chat: {
        ...results.chat.data,
        briefing: results.calls.data.briefing,
        debriefing: results.calls.data.debriefing,
      },
      sources: results.sources.data.sources,
    },
  };
}
