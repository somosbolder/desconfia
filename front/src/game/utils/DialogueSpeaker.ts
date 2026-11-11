/**
 * Name the dialogue shows for Marli, the player. A line written as
 * "Marli: text" is hers, and the dialogue bubble points at her for it. It
 * matches `speakers.player` in the level's `terminal.json`.
 */
export const PLAYER_NAME = "Marli";

const PLAYER_PREFIX = `${PLAYER_NAME}: `;

/** Whether `line` is one of Marli's, written as "Marli: text". */
export function isPlayerLine(line: string): boolean {
  return line.startsWith(PLAYER_PREFIX);
}

/**
 * Gives `name` as the speaker of each line. Marli's lines keep their own
 * name, so an NPC's talk can carry her replies.
 */
export function prependSpeaker(
  name: string,
  lines: readonly string[],
): string[] {
  return lines.map((line) => (isPlayerLine(line) ? line : `${name}: ${line}`));
}
