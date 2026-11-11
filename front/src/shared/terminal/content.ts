import { z } from "zod";

// Frame of every Sof-IA terminal: the office computer and the repair
// terminals of the archive. The text lives in
// public/assets/data/levels/<level>/terminal.json. Each terminal adds its
// own name, help and content to this frame.

const panelSchema = z.object({ title: z.string(), description: z.string() });

export const terminalFrameSchema = z.object({
  /** Names match the dialogue prefixes. Labels add the role, for the chat. */
  speakers: z.object({
    player: z.string(),
    playerLabel: z.string(),
    ai: z.string(),
    aiLabel: z.string(),
  }),
  brand: z.string(),
  title: z.string(),
  status: z.string(),
  missionPrefix: z.string(),
  missionName: z.string(),
  company: z.string(),
  disclaimer: z.string(),
  footer: z.string(),
  close: z.string(),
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
    /** `empty` shows while no conversation was heard. */
    history: panelSchema.extend({ empty: z.string() }),
    /** `note` closes each open source card. */
    sources: panelSchema.extend({ note: z.string() }),
    /** `empty` shows while the level has no objective yet. */
    progress: panelSchema.extend({ empty: z.string() }),
    /** Each terminal brings its own help text. */
    help: z.object({ title: z.string() }),
  }),
});

export type TerminalFrame = z.infer<typeof terminalFrameSchema>;

/** Text of the Ajuda panel, written for one terminal. */
export const terminalHelpSchema = z.object({
  description: z.string(),
  items: z.array(z.string()).min(1),
});

export type TerminalHelp = z.infer<typeof terminalHelpSchema>;
