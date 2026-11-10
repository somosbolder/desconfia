import { speakerInitials, splitSpeakerLine } from "./speakerLine";

describe("splitSpeakerLine", () => {
  it("splits at the first colon, so the text keeps its own", () => {
    expect(
      splitSpeakerLine("Rodrigo · Gestor: Prepare um relatório: o que vimos."),
    ).toEqual({
      speaker: "Rodrigo · Gestor",
      text: "Prepare um relatório: o que vimos.",
    });
  });

  it("leaves a line without a speaker whole", () => {
    expect(splitSpeakerLine("Sem nome aqui")).toEqual({
      speaker: null,
      text: "Sem nome aqui",
    });
  });
});

describe("speakerInitials", () => {
  it("takes the first two letters of the name, in capitals", () => {
    expect(speakerInitials("Rodrigo · Gestor")).toBe("RO");
    expect(speakerInitials("Marli")).toBe("MA");
  });
});
