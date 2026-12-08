import type { MissionDef } from "../types/GameDataTypes";

/** Info keys a floor puzzle reports to its mission, keyed by floor number. */
export interface FloorMission {
  missionId: string;
  /**
   * Collected when the floor's terminal powers on, by its challenge, its
   * switch or its boss. A floor that powers on with the mission has none.
   */
  poweredInfo?: string;
  repairedInfo: string;
}

/** Terminal of each floor with a challenge, as the HUD steps name it. */
const CHALLENGE_TERMINALS: Record<number, string> = {
  1: "Instrução",
  2: "Evidência",
  3: "Verificação",
};

/**
 * Floor without a challenge. Its terminal turns on with a switch or once
 * its boss is beaten, when the level has one there, and with the mission
 * otherwise.
 */
const DECISION_FLOOR = 4;
const DECISION_TERMINAL = "Supervisão";

/**
 * The four floors of an archive level. Mission ids and info keys start
 * with the prefix, so two levels never share them. `gatedDecision` says
 * the decision floor's terminal waits for the player: a switch to flip on
 * level 1, a boss to beat on level 2.
 */
function archiveFloors(
  prefix: string,
  { gatedDecision = false }: { gatedDecision?: boolean } = {},
): Record<number, FloorMission> {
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
    ...(gatedDecision && {
      poweredInfo: `${prefix}andar_${DECISION_FLOOR}_terminal_ligado`,
    }),
    repairedInfo: `${prefix}andar_${DECISION_FLOOR}_decisao_registrada`,
  };
  return floors;
}

/** Floor missions per level id, keyed by floor number. */
export const FLOOR_MISSIONS: Record<string, Record<number, FloorMission>> = {
  level_01: archiveFloors("", { gatedDecision: true }),
  level_02: archiveFloors("fase_2_", { gatedDecision: true }),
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
    const decide = {
      infoKey: mission.repairedInfo,
      text: "Decidir o que fazer com o relatório da Sof-IA",
    };
    if (!mission.poweredInfo) return [decide];
    return [
      {
        infoKey: mission.poweredInfo,
        text: `Ligar o terminal de ${DECISION_TERMINAL}`,
      },
      decide,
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
