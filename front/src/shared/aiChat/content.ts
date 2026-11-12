import { z } from "zod";

import { type RepairSources, sourcesSchema } from "../repairs/content";

// The office before a level: Rodrigo's briefing, then the Sof-IA terminal
// the computer opens. The lines and Sof-IA's draft live in
// public/assets/data/levels/<level>/chat.json. The draft stays apart from
// the verification segments, as in the Lovable prototype. The sources file
// the terminal reads is set in LevelConfig, in the same format as the
// repairs' sources.

/** A line written as "Speaker: text". */
const speakerLineSchema = z
  .string()
  .regex(/^[^:]+: .+$/, "starts with the speaker's name and a colon");

const panelSchema = z.object({ title: z.string(), description: z.string() });

export const aiChatContentSchema = z.object({
  /** Names match the dialogue prefixes. Labels add the role, for the chat. */
  speakers: z.object({
    player: z.string(),
    playerLabel: z.string(),
    ai: z.string(),
    aiLabel: z.string(),
  }),
  /**
   * Rodrigo and Marli talk in the office before the computer, once per run.
   * The "Histórico da missão" panel lists the same lines.
   */
  briefing: z.array(speakerLineSchema).min(1),
  /** Frame of the terminal: sidebar, header and footer texts. */
  terminal: z.object({
    label: z.string(),
    brand: z.string(),
    title: z.string(),
    subtitle: z.string(),
    status: z.string(),
    missionPrefix: z.string(),
    missionName: z.string(),
    company: z.string(),
    disclaimer: z.string(),
    footer: z.string(),
    close: z.string(),
  }),
  /** Labels of the header lights, one per terminal of the archive. */
  modules: z.array(z.string()).min(1),
  nav: z.object({
    restart: z.string(),
    history: z.string(),
    sources: z.string(),
    progress: z.string(),
    help: z.string(),
  }),
  panels: z.object({
    close: z.string(),
    history: panelSchema,
    /** `note` closes each open source card. */
    sources: panelSchema.extend({ note: z.string() }),
    progress: panelSchema,
    help: panelSchema.extend({ items: z.array(z.string()).min(1) }),
  }),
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
  chat: AiChatContent;
  sources: RepairSources;
}

export type AiChatFiles = Record<"chat" | "sources", unknown>;

/**
 * Validates the raw JSON of the conversation and of its sources. Returns
 * the issues instead of throwing, so a broken file leaves the computer
 * usable without the conversation.
 */
export function parseAiChat(
  raw: AiChatFiles,
): { ok: true; content: AiChatBundle } | { ok: false; errors: string[] } {
  const results = {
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

  if (errors.length > 0 || !results.chat.success || !results.sources.success) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    content: {
      chat: results.chat.data,
      sources: results.sources.data.sources,
    },
  };
}
