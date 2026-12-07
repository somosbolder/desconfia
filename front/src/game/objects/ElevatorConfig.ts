// ============================================================
//  ELEVATOR CONFIG
//  The elevator each Portal draws, and the timing of a ride.
// ============================================================

export const ELEVATOR = {
  /**
   * 17 frames: shut with the red light, shut with the green light, then the
   * doors opening, 1px per door per frame, until frame 16 is fully open.
   */
  SHEET: {
    key: "elevator",
    path: "misc/elevator-animation.png",
    frameWidth: 60,
    frameHeight: 63,
  },

  /** The sheet with each frame's open gap cleared, drawn in front of Marli. */
  DOORS_KEY: "elevator_doors",

  /** The doors opening. Played in reverse, they close. */
  OPEN_ANIM: "elevator_open",

  FRAMES: {
    /** Shut, red light: the elevator cannot take Marli yet. */
    OFF: 0,
    /** Shut, green light. */
    ON: 1,
    /** Doors fully open. */
    OPEN: 16,
  },

  /** The 16 frames from shut to open take about 0.8 s. */
  DOOR_FRAME_RATE: 20,

  /**
   * The open cabin is drawn behind Marli and the doors in front of her while
   * she rides. Out of a ride she keeps her own depth, above both. All three
   * stay under the floor objects, which start at 9.
   */
  DEPTH: {
    CABIN: 5,
    RIDER: 6,
    DOORS: 7,
  },

  /** How much Marli's scale shrinks inside the cabin, as she steps back. */
  RIDER_SCALE_DELTA: 0.5,

  /** Pixels per second Marli walks to the doors' middle, about her pace. */
  STEP_SPEED: 580,

  /** Marli walking into the cabin. */
  WALK_IN_MS: 600,

  /** Marli facing the front before the doors close. */
  TURN_MS: 250,

  /** The camera travelling to the other elevator. */
  RIDE_MS: 1500,

  /**
   * Wait between the camera leaving and Sof-IA changing floor: she
   * disappears, then appears on the next floor, 0.65 s each. Her appear
   * starts at this plus 650 ms and ends at this plus 1300 ms. The camera
   * arrives at `RIDE_MS`, and Marli steps out about 1.4 s later. Up to
   * 1600, Sof-IA stands on her spot by then and talks right away.
   */
  SOFIA_DELAY_MS: 1000,

  /**
   * How far left of an elevator's center Sof-IA appears when it asks for
   * tokens, in world px. Half the elevator plus half of her, with room
   * between them. The right side of the floor-3 elevator is too narrow.
   */
  SOFIA_BESIDE_X: 330,

  /** Marli walking out of the cabin. */
  WALK_OUT_MS: 600,
} as const;
