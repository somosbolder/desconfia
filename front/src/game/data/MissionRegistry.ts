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

/** How the HUD steps of an archive level name its floors. */
interface ArchiveSteps {
  /** Terminal of each floor with a challenge, keyed by floor number. */
  terminals: Record<number, string>;
  /**
   * Step of the decision floor while its terminal is off, when a switch
   * or a boss gates it.
   */
  powerOn: string;
  /** Step of the decision floor until the decision is registered. */
  decide: string;
}

/**
 * Floor without a challenge. Its terminal turns on with a switch or once
 * its boss is beaten, when the level has one there, and with the mission
 * otherwise.
 */
const DECISION_FLOOR = 4;

/**
 * The archive levels, keyed by level id. Mission ids and info keys start
 * with the prefix, so two levels never share them. Fase 1 repairs Sof-IA's
 * report, and a switch turns floor 4 on. Fase 2 repairs her blackout
 * timeline, and the invader keeps floor 4 off until it falls.
 */
const ARCHIVE_LEVELS: Record<string, { prefix: string; steps: ArchiveSteps }> =
  {
    level_01: {
      prefix: "",
      steps: {
        terminals: { 1: "Instrução", 2: "Evidência", 3: "Verificação" },
        powerOn: "Ligar o terminal de Supervisão",
        decide: "Decidir o que fazer com o relatório da Sof-IA",
      },
    },
    level_02: {
      prefix: "fase_2_",
      steps: {
        terminals: { 1: "Contexto", 2: "Clareza", 3: "Protocolo" },
        powerOn: "Derrubar o invasor que desligou a Supervisão",
        decide: "Decidir o que fazer com a linha do tempo da Sof-IA",
      },
    },
  };

/**
 * The four floors of an archive level, from the floors its steps name.
 * `gatedDecision` says the decision floor's terminal waits for the player:
 * a switch to flip on level 1, a boss to beat on level 2.
 */
function archiveFloors(
  prefix: string,
  steps: ArchiveSteps,
  { gatedDecision = false }: { gatedDecision?: boolean } = {},
): Record<number, FloorMission> {
  const floors: Record<number, FloorMission> = {};
  for (const floor of Object.keys(steps.terminals).map(Number)) {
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

const LEVEL_FLOORS = Object.entries(ARCHIVE_LEVELS).map(
  ([levelId, { prefix, steps }]) => ({
    levelId,
    steps,
    floors: archiveFloors(prefix, steps, { gatedDecision: true }),
  }),
);

/** Floor missions per level id, keyed by floor number. */
export const FLOOR_MISSIONS: Record<
  string,
  Record<number, FloorMission>
> = Object.fromEntries(
  LEVEL_FLOORS.map(({ levelId, floors }) => [levelId, floors]),
);

const ALL_FLOORS = LEVEL_FLOORS.flatMap(({ steps, floors }) =>
  Object.entries(floors).map(([floor, mission]) => ({
    floor: Number(floor),
    mission,
    steps,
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

function floorSteps(
  floor: number,
  mission: FloorMission,
  steps: ArchiveSteps,
): MissionDef["steps"] {
  const terminal = steps.terminals[floor];
  if (!terminal || !mission.poweredInfo) {
    const decide = { infoKey: mission.repairedInfo, text: steps.decide };
    if (!mission.poweredInfo) return [decide];
    return [{ infoKey: mission.poweredInfo, text: steps.powerOn }, decide];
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
  ALL_FLOORS.map(({ floor, mission, steps }) => [
    mission.missionId,
    {
      id: mission.missionId,
      title: `Andar ${floor}`,
      steps: floorSteps(floor, mission, steps),
    },
  ]),
);
