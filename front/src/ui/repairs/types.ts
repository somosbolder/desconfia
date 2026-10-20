import type { RepairContentBundle } from "@/shared/repairs/content";

/** Contract between RepairHost and each minigame panel. */
export interface RepairPanelProps {
  instanceId: string;
  content: RepairContentBundle;
  /**
   * One validation by the player. Counts only, never the answers, except
   * the supervision's decision, which is its whole answer.
   */
  onAttempt: (result: {
    correct: boolean;
    wrongCount: number;
    choice?: string;
  }) => void;
  /** The repair is solved. The host reports it and closes the panel. */
  onSolved: () => void;
}
