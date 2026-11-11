import type { MissionDef } from "../types/GameDataTypes";

/** Info keys a floor puzzle reports to its mission, keyed by floor number. */
export interface FloorMission {
  missionId: string;
  /** Collected by the floor's challenge. A floor without one has none. */
  poweredInfo?: string;
  repairedInfo: string;
}

const FLOOR_1 = {
  missionId: "andar_1",
  poweredInfo: "andar_1_terminal_ligado",
  repairedInfo: "andar_1_terminal_consertado",
} satisfies FloorMission;

const FLOOR_2 = {
  missionId: "andar_2",
  poweredInfo: "andar_2_terminal_ligado",
  repairedInfo: "andar_2_terminal_consertado",
} satisfies FloorMission;

const FLOOR_3 = {
  missionId: "andar_3",
  poweredInfo: "andar_3_terminal_ligado",
  repairedInfo: "andar_3_terminal_consertado",
} satisfies FloorMission;

// No challenge: the terminal turns on when Maria hands the mission out.
const FLOOR_4: FloorMission = {
  missionId: "andar_4",
  repairedInfo: "andar_4_decisao_registrada",
};

export const FLOOR_MISSIONS: Record<number, FloorMission> = {
  1: FLOOR_1,
  2: FLOOR_2,
  3: FLOOR_3,
  4: FLOOR_4,
};

/**
 * Required info keys per mission. A mission is completed once every key
 * is collected.
 */
export const MissionRequirements: { id: string; requiredInfos: string[] }[] = [
  FLOOR_1,
  FLOOR_2,
  FLOOR_3,
  FLOOR_4,
].map((floor) => ({
  id: floor.missionId,
  requiredInfos: [floor.poweredInfo, floor.repairedInfo].filter(
    (info): info is string => info !== undefined,
  ),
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
  [FLOOR_4.missionId]: {
    id: FLOOR_4.missionId,
    title: "Andar 4",
    steps: [
      {
        infoKey: FLOOR_4.repairedInfo,
        text: "Decidir o que fazer com o relatório da Sof-IA",
      },
    ],
  },
};
