import type {
  LevelChoiceLayout,
  LevelChoiceSnapshot,
} from "../objects/LevelChoiceMenu";

// Test hook for the browser tests: `window.__desconfiaTest` puts Marli next
// to a Tiled object and solves a floor challenge, so a test reaches a spot
// without walking her there. The Game scene installs it outside production,
// like the `?andar` shortcut.

/** Test-only. Installed by the Game scene outside production. */
export interface DesconfiaTestApi {
  /**
   * Puts Marli next to the Tiled object with this name and resolves once
   * she stands on the ground, or once a tutorial holds her. Rejects for
   * an unknown name, a spot next to a portal, while a panel or dialogue is
   * open, while she is on the phone, or when she has not landed after 3 s
   * of game time.
   */
  placeMarli(objectName: string): Promise<void>;
  /**
   * Tiled name of the right switch, charger or chip. On a floor without a
   * challenge, its switch, or null when it has none.
   */
  challengeAnswer(floor: number): string | null;
  /**
   * Starts the floor's mission when needed, solves its challenge without
   * errors and resolves once the terminal is unlocked. The repair stays
   * open.
   */
  solveChallenge(floor: number): Promise<void>;
  /** Time left on the level's clock, in ms. Null on a level without one. */
  missionClockMs(): number | null;
  /**
   * Takes time off the level's clock the way a frame does, so alerts and
   * Game Over follow. A lost window focus does not hold it, so it works
   * from the DevTools console. Does nothing while the clock is held for
   * any other reason.
   */
  skipMissionClock(ms: number): void;
  /**
   * Collects up to `count` AI tokens still on the map, in Tiled order, as if
   * Marli touched them. Returns how many. Throws on a level without tokens.
   */
  collectAiTokens(count: number): number;
  /** The scene's ambient light as an RGB integer. Null without WebGL. */
  ambientColor(): number | null;
  /**
   * The office computer's level choice: whether it is open, its level ids in
   * row order and the cursor row. Closed, with no rows, outside the choice.
   */
  levelChoice(): LevelChoiceSnapshot;
  /**
   * The level choice's game size and the box of each row, in game pixels, so
   * a browser test can move the mouse over a row.
   */
  levelChoiceLayout(): LevelChoiceLayout;
}

declare global {
  interface Window {
    __desconfiaTest?: DesconfiaTestApi;
  }
}

/** Where a target stands: its horizontal center and its base, in world px. */
export interface TestTarget {
  name: string;
  x: number;
  y: number;
}

interface TiledTargetObject {
  name?: string;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  gid?: number;
}

/** How far left of the target Marli lands. */
export const STAND_OFFSET_X = 40;
/** How high above the target's base Marli appears, so she falls onto it. */
export const STAND_LIFT = 130;
/** Same reach as the portals: closer than this, E takes the portal. */
export const PORTAL_REACH = 130;

export function testApiEnabled(envName: string): boolean {
  return envName !== "production";
}

/**
 * A named Tiled object as a target. A point stands where it is. A rectangle
 * stands on the middle of its bottom edge, and a tile object, whose y is
 * already its bottom, on the middle of its width.
 */
export function targetFromTiled(
  obj: TiledTargetObject,
  mapScale: number,
): TestTarget | null {
  if (!obj.name || obj.x === undefined || obj.y === undefined) return null;
  const width = obj.width ?? 0;
  const height = obj.gid === undefined ? (obj.height ?? 0) : 0;
  return {
    name: obj.name,
    x: (obj.x + width / 2) * mapScale,
    y: (obj.y + height) * mapScale,
  };
}

/** The target with this name. Throws with the names there are. */
export function findTarget(
  name: string,
  targets: readonly TestTarget[],
): TestTarget {
  const target = targets.find((candidate) => candidate.name === name);
  if (target) return target;
  const known = [...new Set(targets.map((candidate) => candidate.name))]
    .sort()
    .join(", ");
  throw new Error(`No Tiled object "${name}". Known: ${known}`);
}

/** Where Marli appears to land next to the target. */
export function standPoint(target: TestTarget): { x: number; y: number } {
  return { x: target.x - STAND_OFFSET_X, y: target.y - STAND_LIFT };
}

/**
 * Whether Marli, standing at `x` on the target's floor, is within reach of a
 * portal. Portals measure from their center to hers, so the target's base
 * stands in for her height.
 */
export function nearPortal(
  x: number,
  target: TestTarget,
  portals: readonly { x: number; y: number }[],
): boolean {
  return portals.some(
    (portal) => Math.hypot(portal.x - x, portal.y - target.y) <= PORTAL_REACH,
  );
}
