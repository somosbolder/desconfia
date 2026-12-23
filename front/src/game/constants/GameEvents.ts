export const GameEvents = {
  INTERACTION_PROMPT_SHOWN: "interaction-prompt-shown",
  INTERACTION_PROMPT_HIDDEN: "interaction-prompt-hidden",

  DIALOGUE_STARTED: "dialogue-started",
  DIALOGUE_ENDED: "dialogue-ended",

  SHOW_DIALOGUE_REQUEST: "show-dialogue-request",
  SHOW_CONFIRMATION_REQUEST: "show-confirmation-request",

  MISSION_ACCEPTED: "mission-accepted",
  MISSION_PROGRESS_CHANGED: "mission-progress-changed",
  MISSION_STATUS_CHANGED: "mission-status-changed",
  INFO_COLLECTED: "info-collected",

  OPEN_INTERACTION_UI_REQUEST: "open-interaction-ui-request",
  INTERACTION_SUBMITTED: "interaction-submitted",

  TUTORIAL_SHOWN: "tutorial-shown",
  TUTORIAL_DISMISSED: "tutorial-dismissed",

  /**
   * The player went into a portal and moved to its pair, before the camera
   * pans there. Carries the portal they went into and its pair.
   */
  PORTAL_ENTERED: "portal-entered",
  /** The player came out of a portal. Carries the portal they came out of. */
  PORTAL_EXITED: "portal-exited",

  /**
   * The office computer offers the level choice. Carries the rows, in order,
   * and the row the cursor starts on.
   */
  SHOW_LEVEL_CHOICE_REQUEST: "show-level-choice-request",
  /** The player picked a level in the choice. Carries its id. */
  LEVEL_CHOICE_PICKED: "level-choice-picked",
  /** The player closed the choice without picking a level. */
  LEVEL_CHOICE_CANCELLED: "level-choice-cancelled",
} as const;
