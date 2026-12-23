import { create } from "zustand";
import type {
  DialogueLine,
  SpeakerPositions,
} from "../../shared/dialogue/speakerLine";
import { EventBus } from "../../shared/events/event-bus";

export type DialogueMode = "dialogue" | "confirmation";

const NO_SPEAKER_POSITIONS: SpeakerPositions = {};

export type DialogueQueueItem =
  | {
      mode: "dialogue";
      lines: DialogueLine[];
      callbackId: string;
      position?: { x: number; y: number };
      speakerPositions?: SpeakerPositions;
    }
  | {
      mode: "confirmation";
      message: string;
      speakerName: string;
      callbackId: string;
      position?: { x: number; y: number };
    };

export interface DialogueState {
  dialogueOpen: boolean;
  dialogueMode: DialogueMode;
  dialogueLines: DialogueLine[];
  dialogueCurrentLine: number;
  dialogueConfirmMessage: string;
  dialogueConfirmSpeaker: string;
  dialogueConfirmSelected: number;
  dialogueCallbackId: string;
  dialogueQueue: DialogueQueueItem[];
  dialoguePosition: { x: number; y: number } | null;
  /** Overrides `dialoguePosition` for the lines of these speakers. */
  dialogueSpeakerPositions: SpeakerPositions;
  /**
   * The game holds the open dialogue off screen, as while a video plays
   * between two lines. It shows again, on the same line, once released.
   */
  dialogueHeld: boolean;
  /**
   * Where the dialogue box ends, in px from the top of the canvas, or null
   * while no box shows. What shows with a dialogue goes below it.
   */
  dialogueBottom: number | null;

  showDialogue: (
    lines: DialogueLine[],
    callbackId: string,
    position?: { x: number; y: number },
    speakerPositions?: SpeakerPositions,
  ) => void;
  showConfirmation: (
    message: string,
    speakerName: string,
    callbackId: string,
    position?: { x: number; y: number },
  ) => void;
  advanceDialogue: () => void;
  setConfirmSelection: (index: number) => void;
  moveConfirmSelection: (dir: number) => void;
  confirmDialogueSelection: () => void;
  closeDialogue: () => void;
  dequeueDialogue: () => void;
  setDialogueHeld: (held: boolean) => void;
  setDialogueBottom: (bottom: number | null) => void;
}

const getActiveState = (item: DialogueQueueItem) => {
  if (item.mode === "confirmation") {
    return {
      dialogueOpen: true,
      dialogueMode: "confirmation" as const,
      dialogueLines: [],
      dialogueCurrentLine: 0,
      dialogueCallbackId: item.callbackId,
      dialogueConfirmMessage: item.message,
      dialogueConfirmSpeaker: item.speakerName,
      dialogueConfirmSelected: 0,
      dialoguePosition: item.position ?? null,
      dialogueSpeakerPositions: NO_SPEAKER_POSITIONS,
    };
  }
  return {
    dialogueOpen: true,
    dialogueMode: "dialogue" as const,
    dialogueLines: item.lines,
    dialogueCurrentLine: 0,
    dialogueCallbackId: item.callbackId,
    dialogueConfirmMessage: "",
    dialogueConfirmSpeaker: "",
    dialogueConfirmSelected: 0,
    dialoguePosition: item.position ?? null,
    dialogueSpeakerPositions: item.speakerPositions ?? NO_SPEAKER_POSITIONS,
  };
};

export const useDialogueStore = create<DialogueState>()((set) => ({
  dialogueOpen: false,
  dialogueMode: "dialogue",
  dialogueLines: [],
  dialogueCurrentLine: 0,
  dialogueConfirmMessage: "",
  dialogueConfirmSpeaker: "",
  dialogueConfirmSelected: 0,
  dialogueCallbackId: "",
  dialogueQueue: [],
  dialoguePosition: null,
  dialogueSpeakerPositions: NO_SPEAKER_POSITIONS,
  dialogueHeld: false,
  dialogueBottom: null,

  showDialogue: (lines, callbackId, position, speakerPositions) =>
    set((s) => {
      const item: DialogueQueueItem = {
        mode: "dialogue",
        lines,
        callbackId,
        position,
        speakerPositions,
      };
      if (s.dialogueOpen) {
        return {
          dialogueQueue: [...s.dialogueQueue, item],
        };
      }
      return getActiveState(item);
    }),

  showConfirmation: (message, speakerName, callbackId, position) =>
    set((s) => {
      const item: DialogueQueueItem = {
        mode: "confirmation",
        message,
        speakerName,
        callbackId,
        position,
      };
      if (s.dialogueOpen) {
        return {
          dialogueQueue: [
            ...s.dialogueQueue,
            { ...item, position: s.dialoguePosition ?? item.position },
          ],
        };
      }
      return getActiveState(item);
    }),

  advanceDialogue: () =>
    set((s) => {
      if (!s.dialogueOpen || s.dialogueMode !== "dialogue") return s;
      const nextLine = s.dialogueCurrentLine + 1;
      if (nextLine >= s.dialogueLines.length) {
        return {
          dialogueOpen: false,
          dialogueLines: [],
          dialogueCurrentLine: 0,
          dialogueCallbackId: "",
        };
      }
      return { dialogueCurrentLine: nextLine };
    }),

  setConfirmSelection: (index) => set({ dialogueConfirmSelected: index }),

  moveConfirmSelection: (dir) =>
    set((s) => ({
      dialogueConfirmSelected: (s.dialogueConfirmSelected + dir + 2) % 2,
    })),

  confirmDialogueSelection: () =>
    set((s) => {
      if (!s.dialogueOpen || s.dialogueMode !== "confirmation") return s;
      return {
        dialogueOpen: false,
        dialogueConfirmMessage: "",
        dialogueConfirmSpeaker: "",
        dialogueConfirmSelected: 0,
        dialogueCallbackId: "",
      };
    }),

  closeDialogue: () =>
    set(() => {
      EventBus.emit("dialogue:queue-cleared", undefined);
      return {
        dialogueOpen: false,
        dialogueLines: [],
        dialogueCurrentLine: 0,
        dialogueConfirmMessage: "",
        dialogueConfirmSpeaker: "",
        dialogueConfirmSelected: 0,
        dialogueCallbackId: "",
        dialogueQueue: [],
        dialoguePosition: null,
        dialogueSpeakerPositions: NO_SPEAKER_POSITIONS,
        dialogueHeld: false,
      };
    }),

  setDialogueHeld: (held) => set({ dialogueHeld: held }),

  setDialogueBottom: (bottom) => set({ dialogueBottom: bottom }),

  dequeueDialogue: () =>
    set((s) => {
      const next = s.dialogueQueue[0];
      if (!next) return s;
      return {
        dialogueQueue: s.dialogueQueue.slice(1),
        ...getActiveState(next),
      };
    }),
}));
