import type { MissionDef } from "../types/GameDataTypes";

/**
 * Required info keys per mission. A mission is completed once every key
 * is collected. DesconfIA has no missions yet.
 */
export const MissionRequirements: { id: string; requiredInfos: string[] }[] =
  [];

/** Title and HUD steps per mission, keyed by mission id. */
export const MissionRegistry: Record<string, MissionDef> = {};
