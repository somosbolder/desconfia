import { z } from "zod";

import { terminalHelpSchema } from "../terminal/content";

// Texts shown in a terminal accept two marks: *word* highlights the action
// the player takes, and [KEY] draws a keyboard key. `terminal` names the
// terminal in its header, `hint` fills its bottom bar and `help` its Ajuda
// panel. Every repair terminal starts with these fields.
export const headerSchema = z.object({
  terminal: z.string(),
  title: z.string(),
  instructions: z.string(),
  hint: z.string(),
  help: terminalHelpSchema,
});
