import { act, fireEvent, render, screen } from "@testing-library/react";

import type { DialogueLine } from "@/shared/dialogue/speakerLine";
import { useDialogueStore } from "@/ui/state/dialogue-store";

import { DialoguePanel } from "./DialoguePanel";

jest.mock("@/lib/audio", () => ({
  useAudioAccessibility: () => ({ speak: jest.fn() }),
}));

const CALLBACK_ID = "call";
const LINES: DialogueLine[] = [
  {
    speaker: "rodrigo",
    mood: "surprised_shocked",
    text: "Espera, entrou um plantão na TV.",
  },
  { speaker: "marli", mood: "curious_inquisitive", text: "Apagão?" },
];

function showLines(lines: DialogueLine[]) {
  act(() => {
    useDialogueStore.getState().closeDialogue();
    useDialogueStore.getState().showDialogue(lines, CALLBACK_ID);
  });
}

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

  it("shows the portrait of the speaker's mood beside the name", () => {
    render(<DialoguePanel onComplete={jest.fn()} onDismiss={jest.fn()} />);

    expect(screen.getByText("Rodrigo · Gestor")).toBeInTheDocument();
    const portrait = document.querySelector('img[src^="/assets/characters/"]');
    expect(portrait).toHaveAttribute(
      "src",
      "/assets/characters/rodrigo/surprised_shocked.png",
    );
  });

  it("shows the speaker's initials when the portrait file is missing", () => {
    render(<DialoguePanel onComplete={jest.fn()} onDismiss={jest.fn()} />);

    const portrait = document.querySelector('img[src^="/assets/characters/"]');
    if (!portrait) throw new Error("no portrait");
    fireEvent.error(portrait);

    expect(screen.getByText("RO")).toBeInTheDocument();
    expect(
      document.querySelector('img[src^="/assets/characters/"]'),
    ).toBeNull();
  });

  it("shows no name or portrait for narration", async () => {
    act(() => {
      useDialogueStore.getState().closeDialogue();
      useDialogueStore
        .getState()
        .showDialogue(
          [{ speaker: null, mood: "neutral_calm", text: "Entrar" }],
          CALLBACK_ID,
        );
    });
    render(<DialoguePanel onComplete={jest.fn()} onDismiss={jest.fn()} />);

    expect(await screen.findByText("Entrar")).toBeInTheDocument();
    expect(
      document.querySelector('img[src^="/assets/characters/"]'),
    ).toBeNull();
  });

  it("puts Marli's portrait on the left and the others' on the right", () => {
    showLines([{ speaker: "marli", mood: "neutral_calm", text: "Oi" }]);
    const { unmount } = render(
      <DialoguePanel onComplete={jest.fn()} onDismiss={jest.fn()} />,
    );
    expect(document.querySelector("[data-side]")).toHaveAttribute(
      "data-side",
      "left",
    );
    unmount();

    showLines([{ speaker: "sofia", mood: "neutral_calm", text: "Oi" }]);
    render(<DialoguePanel onComplete={jest.fn()} onDismiss={jest.fn()} />);
    expect(document.querySelector("[data-side]")).toHaveAttribute(
      "data-side",
      "right",
    );
  });

  it("speaks the line without advancing it", () => {
    jest.useFakeTimers();
    render(<DialoguePanel onComplete={jest.fn()} onDismiss={jest.fn()} />);
    // Past the guard against the press that opened it, and past the typing.
    act(() => jest.advanceTimersByTime(2000));

    const icon = document.querySelector('img[src$="icon-text-to-speech.svg"]');
    if (!icon) throw new Error("no speak icon");
    act(() => {
      fireEvent.click(icon);
    });
    expect(useDialogueStore.getState().dialogueCurrentLine).toBe(0);
    jest.useRealTimers();
  });
});
