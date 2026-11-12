/** The dialogue bubble cuts a line's text past this many characters. */
export const MAX_DIALOGUE_LENGTH = 144;

/** A dialogue line split into who says it and what is said. */
export interface SpeakerLine {
  /** The name before the first colon, or null for a line without one. */
  speaker: string | null;
  text: string;
}

/**
 * Splits a line written as "Speaker: text" at its first colon, so the text
 * itself may hold more colons.
 */
export function splitSpeakerLine(line: string): SpeakerLine {
  const match = line.match(/^([^:]+):\s*(.+)$/);
  if (match) return { speaker: match[1], text: match[2] };
  return { speaker: null, text: line };
}

/**
 * Two-letter badge for a speaker without art of their own: "Rodrigo · Gestor"
 * gives "RO".
 */
export function speakerInitials(speaker: string): string {
  return speaker.trim().slice(0, 2).toUpperCase();
}
