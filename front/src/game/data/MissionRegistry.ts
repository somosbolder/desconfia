import type { MissionDef } from "../types/GameDataTypes";

/** Info keys a floor puzzle reports to its mission, keyed by floor number. */
export interface FloorMission {
  missionId: string;
  poweredInfo: string;
  repairedInfo: string;
}

const FLOOR_1: FloorMission = {
  missionId: "andar_1",
  poweredInfo: "andar_1_terminal_ligado",
  repairedInfo: "andar_1_terminal_consertado",
};

export const FLOOR_MISSIONS: Record<number, FloorMission> = { 1: FLOOR_1 };

/**
 * Required info keys per mission. A mission is completed once every key
 * is collected.
 */
export const MissionRequirements: { id: string; requiredInfos: string[] }[] = [
  {
    id: FLOOR_1.missionId,
    requiredInfos: [FLOOR_1.poweredInfo, FLOOR_1.repairedInfo],
  },
];

/** Title and HUD steps per mission, keyed by mission id. */
export const MissionRegistry: Record<string, MissionDef> = {
  [FLOOR_1.missionId]: {
    id: FLOOR_1.missionId,
    title: "Andar 1",
    steps: [
      { infoKey: FLOOR_1.poweredInfo, text: "Religar o terminal de Instrução" },
      {
        infoKey: FLOOR_1.repairedInfo,
        text: "Consertar o terminal de Instrução",
      },
    ],
  },
};
