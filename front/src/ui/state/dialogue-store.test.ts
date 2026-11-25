import { useDialogueStore } from "./dialogue-store";

const MARIA = { x: 300, y: 40 };
const MARLI = { x: 120, y: 60 };

function store() {
  return useDialogueStore.getState();
}

describe("dialogue store", () => {
  beforeEach(() => store().closeDialogue());

  it("keeps where each speaker of a dialogue stands", () => {
    store().showDialogue(["Maria: Oi.", "Marli: Oi."], "talk", MARIA, {
      Marli: MARLI,
    });
    expect(store().dialoguePosition).toEqual(MARIA);
    expect(store().dialogueSpeakerPositions).toEqual({ Marli: MARLI });
  });

  it("opens a queued dialogue with its own speaker positions", () => {
    store().showDialogue(["Maria: Oi."], "talk", MARIA, { Marli: MARLI });
    store().showDialogue(["Maria: Até logo."], "later", MARIA);

    store().advanceDialogue();
    store().dequeueDialogue();

    expect(store().dialogueCallbackId).toBe("later");
    expect(store().dialogueSpeakerPositions).toEqual({});
  });

  it("forgets the speaker positions when the dialogue closes", () => {
    store().showDialogue(["Marli: Oi."], "talk", MARIA, { Marli: MARLI });
    store().closeDialogue();
    expect(store().dialogueSpeakerPositions).toEqual({});
  });

  it("keeps a held dialogue on its line, and closing it drops the hold", () => {
    store().showDialogue(["Rodrigo: Plantão.", "Marli: Apagão?"], "call");
    store().advanceDialogue();
    store().setDialogueHeld(true);

    expect(store().dialogueOpen).toBe(true);
    expect(store().dialogueCurrentLine).toBe(1);

    store().closeDialogue();
    expect(store().dialogueHeld).toBe(false);
  });
});
