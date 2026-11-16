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

  SHOW_BADGE_TOAST: "show-badge-toast",

  TUTORIAL_SHOWN: "tutorial-shown",
  TUTORIAL_DISMISSED: "tutorial-dismissed",

  /**
   * The player went into a portal and moved to its pair, before the camera
   * pans there. Carries the portal they went into and its pair.
   */
  PORTAL_ENTERED: "portal-entered",
  /** The player came out of a portal. Carries the portal they came out of. */
  PORTAL_EXITED: "portal-exited",
} as const;
