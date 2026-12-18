import { z } from "zod";

/** The dialogue bubble cuts a line's text past this many characters. */
export const MAX_DIALOGUE_LENGTH = 144;

/** Who speaks in a level's dialogue. Each id names a portrait folder too. */
export const SPEAKERS = ["marli", "sofia", "rodrigo"] as const;
export type SpeakerId = (typeof SPEAKERS)[number];

/** The name each speaker shows in the dialogue, the history and the terminal. */
export const SPEAKER_NAMES: Record<SpeakerId, string> = {
  marli: "Marli",
  sofia: "Sof-IA",
  rodrigo: "Rodrigo · Gestor",
};

/** Which side of the bubble each speaker's portrait sits on. */
export const SPEAKER_SIDE: Record<SpeakerId, "left" | "right"> = {
  marli: "left",
  sofia: "right",
  rodrigo: "right",
};

/** The reaction a line's portrait shows. Each one is a file of the speaker. */
export const MOODS = [
  "angry_annoyed",
  "bored_unimpressed",
  "curious_inquisitive",
  "happy_pleased",
  "neutral_calm",
  "sad_worried",
  "skeptical_suspicious",
  "surprised_shocked",
] as const;
export type Mood = (typeof MOODS)[number];

/** One line of dialogue, as a level's JSON writes it. */
export interface DialogueLine {
  /** Null for narration: a message of the game, with no name and no face. */
  speaker: SpeakerId | null;
  mood: Mood;
  text: string;
}

/** A line the level's JSON must spell out, with a speaker and a mood. */
export const dialogueLineSchema = z.object({
  speaker: z.enum(SPEAKERS),
  mood: z.enum(MOODS),
  text: z.string().min(1).max(MAX_DIALOGUE_LENGTH),
});

/** A message of the game itself: no speaker, so no name and no portrait. */
export function narration(text: string): DialogueLine {
  return { speaker: null, mood: "neutral_calm", text };
}

/** Where the portrait of a speaker's mood is served from. */
export function portraitPath(speaker: SpeakerId, mood: Mood): string {
  return `/assets/characters/${speaker}/${mood}.png`;
}

/** Position of each speaker in the world, for the bubble's tail. */
export type SpeakerPositions = Partial<
  Record<SpeakerId, { x: number; y: number }>
>;

/**
 * Two-letter badge for a speaker without a portrait: "Rodrigo · Gestor"
 * gives "RO".
 */
export function speakerInitials(name: string): string {
  return name.trim().slice(0, 2).toUpperCase();
}
