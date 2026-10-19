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

const FLOOR_2: FloorMission = {
  missionId: "andar_2",
  poweredInfo: "andar_2_terminal_ligado",
  repairedInfo: "andar_2_terminal_consertado",
};

const FLOOR_3: FloorMission = {
  missionId: "andar_3",
  poweredInfo: "andar_3_terminal_ligado",
  repairedInfo: "andar_3_terminal_consertado",
};

export const FLOOR_MISSIONS: Record<number, FloorMission> = {
  1: FLOOR_1,
  2: FLOOR_2,
  3: FLOOR_3,
};

/**
 * Required info keys per mission. A mission is completed once every key
 * is collected.
 */
export const MissionRequirements: { id: string; requiredInfos: string[] }[] = [
  FLOOR_1,
  FLOOR_2,
  FLOOR_3,
].map((floor) => ({
  id: floor.missionId,
  requiredInfos: [floor.poweredInfo, floor.repairedInfo],
}));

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
  [FLOOR_2.missionId]: {
    id: FLOOR_2.missionId,
    title: "Andar 2",
    steps: [
      { infoKey: FLOOR_2.poweredInfo, text: "Religar o terminal de Evidência" },
      {
        infoKey: FLOOR_2.repairedInfo,
        text: "Consertar o terminal de Evidência",
      },
    ],
  },
  [FLOOR_3.missionId]: {
    id: FLOOR_3.missionId,
    title: "Andar 3",
    steps: [
      {
        infoKey: FLOOR_3.poweredInfo,
        text: "Religar o terminal de Verificação",
      },
      {
        infoKey: FLOOR_3.repairedInfo,
        text: "Consertar o terminal de Verificação",
      },
    ],
  },
};
