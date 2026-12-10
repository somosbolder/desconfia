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

  it("advances on ENTER like SPACE and E, and closes on the last line", () => {
    jest.useFakeTimers();
    const onComplete = jest.fn();
    render(<DialoguePanel onComplete={onComplete} onDismiss={jest.fn()} />);
    // Past the guard against the press that opened it.
    act(() => jest.advanceTimersByTime(100));

    const press = () =>
      act(() => {
        fireEvent.keyDown(window, { key: "Enter" });
      });

    // The first press shows the whole line, the next one moves on.
    press();
    expect(
      screen.getByText("Espera, entrou um plantão na TV."),
    ).toBeInTheDocument();
    press();
    expect(useDialogueStore.getState().dialogueCurrentLine).toBe(1);

    press();
    press();
    expect(onComplete).toHaveBeenCalledWith(CALLBACK_ID);
    expect(useDialogueStore.getState().dialogueOpen).toBe(false);
    jest.useRealTimers();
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
