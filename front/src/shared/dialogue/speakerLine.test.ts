import {
  dialogueLineSchema,
  MAX_DIALOGUE_LENGTH,
  MOODS,
  narration,
  portraitPath,
  SPEAKER_NAMES,
  SPEAKERS,
  speakerInitials,
} from "./speakerLine";

describe("dialogue line", () => {
  it("names the speakers the way the dialogue shows them", () => {
    expect(SPEAKER_NAMES.marli).toBe("Marli");
    expect(SPEAKER_NAMES.sofia).toBe("Sof-IA");
    expect(SPEAKER_NAMES.rodrigo).toBe("Rodrigo · Gestor");
  });

  it("accepts a line with a known speaker and mood", () => {
    const line = { speaker: "sofia", mood: "sad_worried", text: "Oi." };
    expect(dialogueLineSchema.safeParse(line).success).toBe(true);
  });

  it("refuses a speaker written as a name, an unknown mood or a string", () => {
    expect(
      dialogueLineSchema.safeParse({
        speaker: "Sof-IA",
        mood: "neutral_calm",
        text: "Oi.",
      }).success,
    ).toBe(false);
    expect(
      dialogueLineSchema.safeParse({
        speaker: "sofia",
        mood: "unimpressed",
        text: "Oi.",
      }).success,
    ).toBe(false);
    expect(dialogueLineSchema.safeParse("Sof-IA: Oi.").success).toBe(false);
  });

  it("refuses a text past the bubble's limit or an empty text", () => {
    const base = { speaker: "marli", mood: "neutral_calm" };
    expect(
      dialogueLineSchema.safeParse({
        ...base,
        text: "a".repeat(MAX_DIALOGUE_LENGTH),
      }).success,
    ).toBe(true);
    expect(
      dialogueLineSchema.safeParse({
        ...base,
        text: "a".repeat(MAX_DIALOGUE_LENGTH + 1),
      }).success,
    ).toBe(false);
    expect(dialogueLineSchema.safeParse({ ...base, text: "" }).success).toBe(
      false,
    );
  });

  it("makes narration a line with no speaker", () => {
    expect(narration("Entrar")).toEqual({
      speaker: null,
      mood: "neutral_calm",
      text: "Entrar",
    });
  });

  it("builds the portrait path from the speaker and the mood", () => {
    expect(SPEAKERS).toHaveLength(3);
    expect(MOODS).toHaveLength(8);
    expect(portraitPath("marli", "surprised_shocked")).toBe(
      "/assets/characters/marli/surprised_shocked.png",
    );
  });
});

describe("speakerInitials", () => {
  it("takes the first two letters of the name, in capitals", () => {
    expect(speakerInitials("Rodrigo · Gestor")).toBe("RO");
    expect(speakerInitials("Marli")).toBe("MA");
  });
});
