import { useDialogueStore } from "@/ui/state/dialogue-store";
import { type GameUIState, useGameUIStore } from "@/ui/state/game-ui-store";

type PauseInputs = Pick<
  GameUIState,
  | "gameStarted"
  | "loading"
  | "introData"
  | "activeRepair"
  | "levelTransition"
  | "levelResult"
  | "gameOver"
  | "backpackOpen"
  | "badgeGalleryOpen"
  | "levelChoiceOpen"
  | "creditsOpen"
>;

/**
 * Whether the pause menu may open: in a level the player sees, with no
 * dialogue and no other panel up. Those panels hold the game on their own.
 */
export function pauseAllowed(ui: PauseInputs, dialogueOpen: boolean): boolean {
  return (
    ui.gameStarted &&
    !ui.loading &&
    !dialogueOpen &&
    ui.introData === null &&
    ui.activeRepair === null &&
    ui.levelTransition === null &&
    ui.levelResult === null &&
    !ui.gameOver &&
    !ui.backpackOpen &&
    !ui.badgeGalleryOpen &&
    !ui.levelChoiceOpen &&
    !ui.creditsOpen
  );
}

/** `pauseAllowed` for the stores as they are now. */
export function canPause(): boolean {
  return pauseAllowed(
    useGameUIStore.getState(),
    useDialogueStore.getState().dialogueOpen,
  );
}

/** `pauseAllowed`, re-rendering as the stores change. */
export function usePauseAllowed(): boolean {
  const dialogueOpen = useDialogueStore((s) => s.dialogueOpen);
  return useGameUIStore((s) => pauseAllowed(s, dialogueOpen));
}
