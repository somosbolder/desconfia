import { act, fireEvent, render, screen } from "@testing-library/react";

import { useDialogueStore } from "@/ui/state/dialogue-store";

import { DialoguePanel } from "./DialoguePanel";

jest.mock("@/lib/audio", () => ({
  useAudioAccessibility: () => ({ speak: jest.fn() }),
}));

const CALLBACK_ID = "call";
const LINES = [
  "Rodrigo · Gestor: Espera, entrou um plantão na TV.",
  "Marli: Apagão?",
];

describe("DialoguePanel", () => {
  beforeEach(() => {
    act(() => {
      useDialogueStore.getState().closeDialogue();
      useDialogueStore.getState().showDialogue(LINES, CALLBACK_ID);
    });
  });

  it("dismisses on a new ESC press, not on a held one", () => {
    const onDismiss = jest.fn();
    render(<DialoguePanel onComplete={jest.fn()} onDismiss={onDismiss} />);
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    act(() => {
      fireEvent.keyDown(window, { key: "Escape", repeat: true });
    });
    expect(onDismiss).not.toHaveBeenCalled();
    expect(useDialogueStore.getState().dialogueOpen).toBe(true);

    act(() => {
      fireEvent.keyDown(window, { key: "Escape" });
    });
    expect(onDismiss).toHaveBeenCalledWith(CALLBACK_ID);
    expect(useDialogueStore.getState().dialogueOpen).toBe(false);
  });

  it("shows nothing and takes no key while the game holds it", () => {
    const onDismiss = jest.fn();
    act(() => useDialogueStore.getState().setDialogueHeld(true));
    render(<DialoguePanel onComplete={jest.fn()} onDismiss={onDismiss} />);

    expect(screen.queryByRole("dialog")).toBeNull();
    act(() => {
      fireEvent.keyDown(window, { key: " " });
      fireEvent.keyDown(window, { key: "Escape" });
    });
    expect(onDismiss).not.toHaveBeenCalled();
    expect(useDialogueStore.getState().dialogueCurrentLine).toBe(0);

    act(() => useDialogueStore.getState().setDialogueHeld(false));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    act(() => {
      fireEvent.keyDown(window, { key: "Escape" });
    });
    expect(onDismiss).toHaveBeenCalledWith(CALLBACK_ID);
  });
});
