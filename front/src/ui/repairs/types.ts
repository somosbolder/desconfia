import type { BackpackBlock } from "@/shared/events/game-events";
import type { RepairContentBundle } from "@/shared/repairs/content";

/** Contract between RepairHost and each minigame panel. */
export interface RepairPanelProps {
  instanceId: string;
  content: RepairContentBundle;
  /** Context blocks inserted in the terminal. The level 1 panels ignore them. */
  blocks?: readonly BackpackBlock[];
  /**
   * One validation by the player: counts and the ids of the options picked,
   * never their text. `choice` is the supervision's decision, which is its
   * whole answer.
   */
  onAttempt: (result: {
    correct: boolean;
    wrongCount: number;
    choices: readonly string[];
    choice?: string;
  }) => void;
  /**
   * A wrong check's feedback shows now, after its animation if it has one.
   * The host plays the error sound then.
   */
  onFail?: () => void;
  /** The repair is solved. The host reports it and closes the panel. */
  onSolved: () => void;
}
