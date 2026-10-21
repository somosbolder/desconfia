import type { QuestManager } from "../objects/QuestManager";
import type { PlaceholderSystem } from "../systems/PlaceholderSystem";
import type { InteractiveType } from "./InteractiveTypes";

/**
 * Conjunto de Tipos de Dados e DTOs (Data Transfer Objects)
 * utilizados para transportar informações entre Sistemas de Jogo, Dados e UI.
 * Segue o princípio de Separation of Concerns (SoC).
 */

export interface MissionStepDef {
  infoKey: string;
  text: string;
  categoryType?: InteractiveType;
  progressGetter?: () => { filled: number; total: number };
}

export interface MissionDef {
  id: string;
  title: string;
  steps: MissionStepDef[];
}

export interface NpcDialogues {
  /** The NPC's presentation, said before its first mission. */
  intro: string[];
  /** What the NPC says once the level is complete, before its result. */
  outro?: string[];
}

export interface NpcData {
  name: string;
  dialogues?: NpcDialogues;
}

export interface NpcsJson {
  npcs: Record<string, NpcData>;
}

export interface CollectibleMetadata {
  title: string;
  author?: string;
  year?: string;
  place?: string;
  dimensions?: string;
}

export interface CollectibleEducational {
  description: string;
  medium?: string;
  opinion?: string;
  dimensions?: string;
}

export interface CollectibleAssets {
  sprite: string;
  scaleOnMap?: number;
  scaleOnInspect?: number;
}

export interface BoardMetadata {
  position: { x: number; y: number; rotation: number };
  connectedTo: string[];
}

export interface CollectibleData {
  id: string;
  metadata: CollectibleMetadata;
  educational: CollectibleEducational;
  assets: CollectibleAssets;
  board?: BoardMetadata;
}

export interface CollectiblesJson {
  COLLECTIBLE: Record<string, CollectibleData>;
}

export interface ContentJson {
  npcs: Record<string, NpcData>;
  collectibles: CollectiblesJson;
}

export interface UIInitData {
  questManager: QuestManager;
  missionDefs: Record<string, MissionDef>;
  placeholderSystem: PlaceholderSystem;
}

export interface InteractionUIData {
  placeholderId: string | string[];
  instanceId: string;
  type: string;
  availableItems: { id: string; name: string }[];
  state?: {
    filledSlots?: (string | null)[];
    [key: string]: unknown;
  };
}

export interface InteractionSubmittedData {
  instanceId: string;
  placedItems: (string | null)[];
  [key: string]: unknown;
}
