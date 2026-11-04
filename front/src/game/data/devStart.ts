import { env } from "@/lib/env";

// Test shortcut: `/game?andar=4` opens the archive on floor 4, with the
// floors below done without errors. `?andar=1` opens the archive from the
// start, skipping the office. Production ignores it, so players always
// start in the office.

/** Level the shortcut opens, the one with the floors. */
export const DEV_START_LEVEL_ID = "level_01";

const PARAM = "andar";

/**
 * The floor to start on, from the page query. Null in production, without
 * the parameter, or with a floor that is not a whole number from 1 up.
 */
export function parseDevStartFloor(
  search: string,
  envName: string,
): number | null {
  if (envName === "production") return null;
  const raw = new URLSearchParams(search).get(PARAM);
  if (!raw) return null;
  const floor = Number(raw);
  return Number.isInteger(floor) && floor >= 1 ? floor : null;
}

let taken = false;

function currentDevStartFloor(): number | null {
  if (taken || typeof window === "undefined") return null;
  return parseDevStartFloor(window.location.search, env.client.env);
}

/** Whether the page asks to start on a floor. Does not use the request up. */
export function hasDevStartFloor(): boolean {
  return currentDevStartFloor() !== null;
}

/**
 * The floor the page asks to start on, once per page load. A level played
 * after it, or the same level restarted, starts from the beginning.
 */
export function takeDevStartFloor(): number | null {
  const floor = currentDevStartFloor();
  taken = true;
  return floor;
}
