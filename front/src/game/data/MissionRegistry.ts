import type { MissionDef } from "../types/GameDataTypes";

/** Info keys a floor puzzle reports to its mission, keyed by floor number. */
export interface FloorMission {
  missionId: string;
  /** Collected by the floor's challenge. A floor without one has none. */
  poweredInfo?: string;
  repairedInfo: string;
}

/** Terminal of each floor with a challenge, as the HUD steps name it. */
const CHALLENGE_TERMINALS: Record<number, string> = {
  1: "Instrução",
  2: "Evidência",
  3: "Verificação",
};

/** Floor without a challenge: its terminal turns on with the mission. */
const DECISION_FLOOR = 4;

/**
 * The four floors of an archive level. Mission ids and info keys start
 * with the prefix, so two levels never share them.
 */
function archiveFloors(prefix: string): Record<number, FloorMission> {
  const floors: Record<number, FloorMission> = {};
  for (const floor of Object.keys(CHALLENGE_TERMINALS).map(Number)) {
    floors[floor] = {
      missionId: `${prefix}andar_${floor}`,
      poweredInfo: `${prefix}andar_${floor}_terminal_ligado`,
      repairedInfo: `${prefix}andar_${floor}_terminal_consertado`,
    };
  }
  floors[DECISION_FLOOR] = {
    missionId: `${prefix}andar_${DECISION_FLOOR}`,
    repairedInfo: `${prefix}andar_${DECISION_FLOOR}_decisao_registrada`,
  };
  return floors;
}

/** Floor missions per level id, keyed by floor number. */
export const FLOOR_MISSIONS: Record<string, Record<number, FloorMission>> = {
  level_01: archiveFloors(""),
  level_02: archiveFloors("fase_2_"),
};

const ALL_FLOORS = Object.values(FLOOR_MISSIONS).flatMap((floors) =>
  Object.entries(floors).map(([floor, mission]) => ({
    floor: Number(floor),
    mission,
  })),
);

/**
 * Required info keys per mission. A mission is completed once every key
 * is collected.
 */
export const MissionRequirements: { id: string; requiredInfos: string[] }[] =
  ALL_FLOORS.map(({ mission }) => ({
    id: mission.missionId,
    requiredInfos: [mission.poweredInfo, mission.repairedInfo].filter(
      (info): info is string => info !== undefined,
    ),
  }));

function floorSteps(floor: number, mission: FloorMission): MissionDef["steps"] {
  const terminal = CHALLENGE_TERMINALS[floor];
  if (!terminal || !mission.poweredInfo) {
    return [
      {
        infoKey: mission.repairedInfo,
        text: "Decidir o que fazer com o relatório da Sof-IA",
      },
    ];
  }
  return [
    { infoKey: mission.poweredInfo, text: `Religar o terminal de ${terminal}` },
    {
      infoKey: mission.repairedInfo,
      text: `Consertar o terminal de ${terminal}`,
    },
  ];
}

/** Title and HUD steps per mission, keyed by mission id. */
export const MissionRegistry: Record<string, MissionDef> = Object.fromEntries(
  ALL_FLOORS.map(({ floor, mission }) => [
    mission.missionId,
    {
      id: mission.missionId,
      title: `Andar ${floor}`,
      steps: floorSteps(floor, mission),
    },
  ]),
);
