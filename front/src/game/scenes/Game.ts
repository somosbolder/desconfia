import * as Phaser from "phaser";
import { Scene, WEBGL } from "phaser";
import {
  AI_TOKEN_LEVELS_STAT,
  aiTokenBadgeProgress,
  BADGE_CATALOG,
  badgeIconPath,
  bossUnhurtStat,
  levelCompletedStat,
  levelPerfectStat,
  levelUnhurtStat,
  TEMP_SHOW_ALL_BADGES,
} from "@/lib/badgeCatalog";
import { env } from "@/lib/env";
import { countInSession } from "@/lib/gameSession";
import { type AiChatBundle, parseAiChat } from "../../shared/aiChat/content";
import type { DialogueLine } from "../../shared/dialogue/speakerLine";
import { EventBus } from "../../shared/events/event-bus";
import type {
  AiTokenShortfallData,
  BackpackBlock,
  CollectiblesSyncData,
  CutsceneData,
  GameEventMap,
} from "../../shared/events/game-events";
import { REPAIR_BLOCK_SLOTS } from "../../shared/repairs/blockPuzzle";
import {
  BLOCK_REPAIR_KINDS,
  parseRepairContent,
  type RepairContentBundle,
  type RepairKind,
} from "../../shared/repairs/content";
import { useDialogueStore, useGameUIStore } from "../../ui/state/game-ui-store";
import {
  AudioManager,
  getLevelAudioManifest,
  loadGlobalAudio,
  loadLevelAudio,
} from "../audio";
import { GameEvents } from "../constants/GameEvents";
import { Actions } from "../constants/KeyBindings";
import { LayoutConfig } from "../constants/LayoutConfig";
import { ProgressionEvents } from "../constants/ProgressionEvents";
import { SceneNames } from "../constants/SceneNames";
import { ScoringEvents } from "../constants/ScoringEvents";
import { parseContextBlocks } from "../data/ContextBlockContent";
import { takeDevStartFloor } from "../data/devStart";
import {
  type FloorContent,
  floorRubric,
  parseFloorContent,
} from "../data/FloorContent";
import {
  type CallVideo,
  DEFAULT_AMBIENT_COLOR,
  GLOBAL_ASSETS,
  LEVEL_ASSETS,
  LEVEL_REGISTRY,
  type LevelDefinition,
  START_LEVEL_ID,
} from "../data/LevelConfig";
import {
  FLOOR_MISSIONS,
  MissionRegistry,
  MissionRequirements,
} from "../data/MissionRegistry";
import { getRepairKind } from "../data/RepairConfig";
import {
  type DesconfiaTestApi,
  findTarget,
  nearPortal,
  standPoint,
  type TestTarget,
  targetFromTiled,
  testApiEnabled,
} from "../data/testApi";
import { LaserFactory } from "../factories/LaserFactory";
import { MovingPlatformFactory } from "../factories/MovingPlatformFactory";
import { MechanicsManager } from "../mechanics/MechanicsManager";
import { EffectsManager } from "../objects/EffectsManager";
import { Elevator } from "../objects/Elevator";
import { IrisTransition } from "../objects/IrisTransition";
import { CarryableItem } from "../objects/interactives/CarryableItem";
import { DraggableItem } from "../objects/interactives/DraggableItem";
import { Laser } from "../objects/Laser";
import { LASER } from "../objects/LaserConfig";
import type {
  LevelChoiceLayout,
  LevelChoiceSnapshot,
} from "../objects/LevelChoiceMenu";
import { LevelManager } from "../objects/LevelManager";
import { MapManager } from "../objects/MapManager";
import { MovingPlatform } from "../objects/MovingPlatform";
import { MOVING_PLATFORM } from "../objects/MovingPlatformConfig";
import { Npc } from "../objects/Npc";
import { Player } from "../objects/Player";
import { PLAYER_MOVEMENT, PLAYER_SPAWN } from "../objects/PlayerConfig";
import type { Portal } from "../objects/Portal";
import { ProgressionManager } from "../objects/ProgressionManager";
import { QuestManager, QuestStatus } from "../objects/QuestManager";
import { ScoreManager } from "../objects/ScoreManager";
import { TokenGateLabel } from "../objects/TokenGateLabel";
import { AiTokenSystem } from "../systems/AiTokenSystem";
import { analytics } from "../systems/AnalyticsSystem";
import {
  type FloorLine,
  floorLines,
  floorOf,
  parseTokenSpots,
  type TokenSpot,
  tokenShortfall,
  tokensAsked,
  tokensUpTo,
} from "../systems/aiTokens";
import { BadgeSystem } from "../systems/BadgeSystem";
import { BossSystem } from "../systems/BossSystem";
import {
  BADGE_BOARD_RANGE,
  type BadgeBoardSpot,
  boardReachX,
  findNearbyBadgeBoard,
  parseBadgeBoards,
} from "../systems/badgeBoard";
import { BADGE_SILHOUETTE_COLOR, isBadgeShown } from "../systems/badgeSlots";
import {
  bossSwitchNames,
  namedObject,
  readBossPatterns,
} from "../systems/boss";
import { CollectibleSystem } from "../systems/CollectibleSystem";
import { ContextBlockSystem, hasTile } from "../systems/ContextBlockSystem";
import {
  parseContextBlockSpots,
  placeContextBlocks,
} from "../systems/contextBlockSpots";
import {
  type FloorPuzzleHooks,
  FloorPuzzleSystem,
} from "../systems/FloorPuzzleSystem";
import { unclaimedFloorObjects } from "../systems/floorPuzzle";
import { processModularData } from "../systems/GameDataLoader";
import { HintKeySystem, type HintTarget } from "../systems/HintKeySystem";
import { offKeyDown, onKeyDown } from "../systems/InputManager";
import { LaserSystem } from "../systems/LaserSystem";
import { respawnPosition } from "../systems/laser";
import {
  choiceUnlocked,
  findNearbyLevelTransition,
  initialChoiceIndex,
  LEVEL_TRANSITION_RANGE,
  type LevelTransitionSpot,
  leadsTo,
  levelChain,
  type NextLevelOf,
  parseLevelTransitions,
  previousLevelOf,
  RETURN_OFFSET_X,
  resolveLevelTarget,
} from "../systems/levelTransition";
import { MariaGuideSystem } from "../systems/MariaGuideSystem";
import { MovingPlatformSystem } from "../systems/MovingPlatformSystem";
import {
  type MapBadgeSpot,
  type MapImageSpot,
  parseMapBadges,
  parseMapImages,
} from "../systems/mapImages";
import { luma, MapLightSet, parseMapLights } from "../systems/mapLights";
import { portalLocked } from "../systems/mariaGuide";
import {
  clockSeconds,
  MissionClock,
  minutesLeft,
} from "../systems/missionClock";
import { parsePlatformImages } from "../systems/movingPlatform";
import { ObjectLayerProcessor } from "../systems/ObjectLayerProcessor";
import { PersistenceBridge } from "../systems/PersistenceBridge";
import {
  type PlaceholderInstance,
  PlaceholderSystem,
} from "../systems/PlaceholderSystem";
import { getInteractionConfig } from "../systems/placeholderInteraction";
import { type MapData, TiledMapLoader } from "../systems/TiledMapLoader";
import { TutorialSystem } from "../systems/TutorialSystem";
import { WeightButtonSystem } from "../systems/WeightButtonSystem";
import type { ProgressionWhere } from "../types/AnalyticsTypes";
import type { GameDataAccessor } from "../types/GameDataAccessor";
import type {
  CollectibleData,
  ContentJson,
  MissionDef,
} from "../types/GameDataTypes";
import type { UserProgressState } from "../types/ProgressionTypes";
import type { ScoringPayload } from "../types/ScoringTypes";
import { resolveFollowOffsetY } from "../utils/CameraFraming";
import { TiledUtils } from "../utils/TiledUtils";
import type { UIScene } from "./UIScene";

/** Black circle closing on one level and opening on the next, in ms. */
const LEVEL_TRANSITION_IRIS_MS = 1500;

/**
 * Wait between the level opening and Sof-IA starting to appear, in ms, so
 * the opening circle has reached her and the player sees her show up. Her
 * appear takes 650 ms. Up to 850, she is there before the circle is open,
 * which lets Marli go at the latest.
 */
const SOFIA_APPEAR_DELAY_MS = 400;

/** Fade-in of the level's background music, in ms. */
const LEVEL_MUSIC_FADE_IN_MS = 1500;

/** Registry flag: Rodrigo's briefing already played in this run. */
const BRIEFING_PLAYED_KEY = "office_briefing_played";

/** The level after another one in the story. */
const nextLevelOf: NextLevelOf = (levelId) =>
  LEVEL_REGISTRY[levelId]?.nextLevelId;

/** Registry flag: the level's intro video already played in this run. */
const INTRO_VIDEO_PLAYED_KEY = "intro_video_played";

/** How long a critical-time alert stays on screen, in ms. */
const CLOCK_ALERT_TOAST_MS = 5000;

/** What a block terminal says when Marli carries more blocks than it reads. */
const TOO_MANY_BLOCKS_MESSAGE = `O terminal lê no máximo ${REPAIR_BLOCK_SLOTS} blocos. Abra a mochila e solte um.`;

/** How long that ask stays on screen, in ms. */
const TOO_MANY_BLOCKS_TOAST_MS = 4000;

/**
 * How long Marli's phone rings before she reaches for it, in ms. It keeps
 * ringing while she takes it out, until it is at her ear.
 */
const PHONE_RING_MS = 1500;

/** Pause after a video in a call, before the office lights change, in ms. */
const CALL_VIDEO_BEAT_MS = 1000;

/** How long the office lights take to change after a call's video, in ms. */
const CALL_VIDEO_DIM_MS = 1500;

/** Registry key: the ambient light a call's video left, for the run. */
const STORY_AMBIENT_KEY = "story_ambient_color";

/**
 * Camera bounds along one axis. A map smaller than the view would sit pinned
 * to the top-left corner, so on that axis the bounds reach a view past each
 * edge and the camera keeps the player centred.
 */
function cameraAxisBounds(worldSize: number, viewSize: number) {
  if (worldSize >= viewSize) return { start: 0, size: worldSize };
  return { start: -viewSize, size: worldSize + viewSize * 2 };
}

/** An elevator that asks for AI tokens before it goes up, and its sign. */
interface TokenGate {
  portal: Portal;
  required: number;
  /** What Sof-IA says beside it while tokens are short. */
  lines: DialogueLine[];
  label: TokenGateLabel;
}

export class Game extends Scene implements GameDataAccessor {
  private static readonly EMPTY_COLLECTIBLES = { COLLECTIBLE: {} } as const;

  player!: Player;
  npcs: Npc[] = [];
  portals: Portal[] = [];
  questManager!: QuestManager;
  private scoreManager!: ScoreManager;
  private readonly mapScale = LayoutConfig.GAME.MAP_SCALE;

  stairsLayer: Phaser.Tilemaps.TilemapLayer | null = null;
  colliders: Phaser.Tilemaps.TilemapLayer[] = [];
  private effects!: EffectsManager;
  private levelManager!: LevelManager;
  private isDialogueOpen: boolean = false;
  private tutorialSetDialogueOpen: boolean = false;
  private levelCompleted: boolean = false;
  private objectLayerProcessor!: ObjectLayerProcessor;
  private collectibleSystem!: CollectibleSystem;
  public placeholderSystem!: PlaceholderSystem;
  private hintKeySystem!: HintKeySystem;
  private tutorialSystem!: TutorialSystem;
  public badgeSystem!: BadgeSystem;
  public mechanicsManager!: MechanicsManager;
  public persistenceBridge!: PersistenceBridge;
  private progressionManager!: ProgressionManager;
  private draggableItems: DraggableItem[] = [];
  private carryableItems: CarryableItem[] = [];
  private movingPlatforms: MovingPlatform[] = [];
  private itemsInteracted: Set<string> = new Set();
  private eventBusUnsubs: Array<() => void> = [];
  private repairContent: RepairContentBundle | null = null;
  /** Conversations the computer opens, by the level it leads to. */
  private aiChats: Map<string, AiChatBundle> = new Map();
  private activeRepair: { instanceId: string; kind: RepairKind } | null = null;
  private repairAttempts: Map<string, number> = new Map();
  /** First time each terminal opened, in ms, for the repair's duration. */
  private repairStartedAt: Map<string, number> = new Map();
  private repairWrongValidations: Map<string, number> = new Map();
  private floorContents: FloorContent[] = [];
  private floorPuzzles: FloorPuzzleSystem[] = [];
  /** Maria handing the floors out, or null when the map has no NPC. */
  private mariaGuide: MariaGuideSystem | null = null;
  /** Lines said on each floor in this run, for the terminals' history. */
  private floorDialogues: Map<number, DialogueLine[]> = new Map();
  /** Lights placed in Tiled, or null when the level has no map. */
  private mapLights: MapLightSet | null = null;
  /** The ambient light the scene shows now, as an RGB integer. */
  private ambientColor: number = DEFAULT_AMBIENT_COLOR;
  /** How lit the blackout lights are, from 0 to 1. See `blackoutFor`. */
  private blackout = 0;
  /** The level's context blocks and Marli's backpack, or null without them. */
  private contextBlocks: ContextBlockSystem | null = null;
  private lasers: Laser[] = [];
  private laserSystem: LaserSystem | null = null;
  /** Laser hits in this run of the level, for its badges. */
  private laserHits = 0;
  /** Times the boss sent Marli back in this run, for its badges. */
  private bossHits = 0;
  private weightButtons: WeightButtonSystem | null = null;
  /** The boss of a floor whose JSON has one, or null. */
  private bossSystem: BossSystem | null = null;
  /** The boss fight under way, for its attempt event, or null. */
  private bossAttempt: {
    where: ProgressionWhere;
    attempt: number;
    startedAt: number;
  } | null = null;
  /** The map's `SpawnPoint`, in world px, where a laser hit respawns Marli. */
  private mapSpawn: { x: number; y: number } = {
    x: PLAYER_SPAWN.X,
    y: PLAYER_SPAWN.Y,
  };
  /** The level's AI tokens, or null in a level without them. */
  private aiTokens: AiTokenSystem | null = null;
  /** Elevators that ask for AI tokens before they go up. */
  private tokenGates: TokenGate[] = [];
  /** The line each floor stands on, from its elevators. */
  private floorLines: FloorLine[] = [];
  /** The floor the HUD shows Marli on, or null before she stands on one. */
  private playerFloor: number | null = null;
  /** The token shortfall the HUD shows, or null. */
  private aiTokenShortfall: AiTokenShortfallData | null = null;
  private isBackpackOpen: boolean = false;
  /** The backpack tutorial is open. It holds Marli and the clock. */
  private isBackpackTutorialOpen: boolean = false;
  /** The backpack tutorial already showed in this run of the level. */
  private backpackTutorialShown: boolean = false;
  private sceneEventUnsubs: Array<() => void> = [];
  private levelTransitions: LevelTransitionSpot[] = [];
  /** The office boards whose E opens the badge panel. */
  private badgeBoards: BadgeBoardSpot[] = [];
  /** Target of the open AI terminal, or the level being loaded after it. */
  private pendingLevelId: string | null = null;
  private isLevelTransitionOpen: boolean = false;
  /** The office computer's level choice is open, with the menu in the UI scene. */
  private isLevelChoiceOpen: boolean = false;
  /** The computer spot whose level choice is open. */
  private choiceSpot: LevelTransitionSpot | null = null;
  /** Mirrors the React badge gallery, which holds the player while open. */
  private isBadgeGalleryOpen: boolean = false;
  /**
   * How far the end of the level went: the victory video, Maria's farewell,
   * then the result panel, then the way back to the office.
   */
  private levelEnding:
    | "none"
    | "video"
    | "farewell"
    | "result"
    | "credits"
    | "leaving" = "none";
  private irisOpenOnCreate: boolean = false;
  /** The level whose result sent Marli here, or null. */
  private returnFromLevelId: string | null = null;
  /** The spot that leads to that level, where Marli comes back. */
  private returnSpot: LevelTransitionSpot | null = null;
  /** The intro video shows before the level starts, so music and calls wait. */
  private introVideoPending: boolean = false;
  private mapBadges: MapBadgeSpot[] = [];
  /** Countdown of a timed level, or null when the level has none. */
  private missionClock: MissionClock | null = null;
  /** The player got control, so the clock may run. */
  private clockStarted: boolean = false;
  /**
   * The window lost focus. A hidden tab needs no flag: Phaser stops its
   * loop then, and the clock with it.
   */
  private isWindowBlurred: boolean = false;
  /** A tutorial that blocks movement is on screen, which holds the clock. */
  private isTutorialBlocking: boolean = false;
  /** What the HUD shows, so the store changes once per second. */
  private shownClock: { seconds: number; critical: boolean } | null = null;
  /** The clock ran out: the defeat video, the Game Over panel, the retry. */
  private gameOver: "none" | "video" | "shown" | "retrying" = "none";

  private levelId: string = START_LEVEL_ID;
  private levelDef!: LevelDefinition;
  public contentData: ContentJson = {
    collectibles: Game.EMPTY_COLLECTIBLES,
  };

  constructor() {
    super(SceneNames.GAME);
  }

  // GameDataAccessor implementation
  public getCollectibles() {
    return this.contentData.collectibles;
  }

  init(data?: { levelId: string; irisOpen?: boolean; returnFrom?: string }) {
    this.levelId = data?.levelId || START_LEVEL_ID;
    this.levelDef = LEVEL_REGISTRY[this.levelId];

    if (!this.levelDef) {
      console.error(
        `[Game] Level definition not found for ID: ${this.levelId}`,
      );
      this.levelId = START_LEVEL_ID;
      this.levelDef = LEVEL_REGISTRY[START_LEVEL_ID];
    }

    // Reset state for scene restarts
    this.isDialogueOpen = false;
    this.levelCompleted = false;
    this.itemsInteracted.clear();
    this.repairContent = null;
    this.aiChats = new Map();
    this.activeRepair = null;
    this.repairAttempts.clear();
    this.repairStartedAt.clear();
    this.repairWrongValidations.clear();
    this.floorContents = [];
    this.floorPuzzles = [];
    this.mariaGuide = null;
    this.bossSystem = null;
    this.bossAttempt = null;
    this.floorDialogues.clear();
    this.contextBlocks = null;
    this.weightButtons = null;
    this.laserSystem = null;
    this.laserHits = 0;
    this.bossHits = 0;
    this.aiTokens = null;
    this.tokenGates = [];
    this.floorLines = [];
    this.playerFloor = null;
    this.aiTokenShortfall = null;
    this.isBackpackOpen = false;
    this.isBackpackTutorialOpen = false;
    this.backpackTutorialShown = false;
    this.levelTransitions = [];
    this.badgeBoards = [];
    this.pendingLevelId = null;
    this.isLevelTransitionOpen = false;
    this.isLevelChoiceOpen = false;
    this.choiceSpot = null;
    useGameUIStore.getState().setLevelChoiceOpen(false);
    this.isBadgeGalleryOpen = false;
    this.levelEnding = "none";
    this.irisOpenOnCreate = data?.irisOpen ?? false;
    this.returnFromLevelId = data?.returnFrom ?? null;
    this.returnSpot = null;
    this.introVideoPending = false;
    this.mapBadges = [];
    // A retry starts the clock over, at its full duration.
    this.missionClock = this.levelDef.clock
      ? new MissionClock(this.levelDef.clock)
      : null;
    this.clockStarted = false;
    // A focus change during the restart reaches no listener, so the level
    // starts as focused rather than risk a clock that never runs.
    this.isWindowBlurred = false;
    this.isTutorialBlocking = false;
    this.shownClock = null;
    this.gameOver = "none";
    this.unsubscribeFromEventBus();
    // No level starts under the gallery.
    if (useGameUIStore.getState().badgeGalleryOpen) {
      useGameUIStore.getState().setBadgeGalleryOpen(false);
    }
    this.contentData = {
      collectibles: Game.EMPTY_COLLECTIBLES,
    };
  }

  preload() {
    // After a level transition the circle already closed to black. The
    // loading screen stays up for at least MIN_LEVEL_LOADING_MS and would
    // hide the circle opening, so the next level loads behind the black.
    if (!this.irisOpenOnCreate) {
      window.dispatchEvent(
        new CustomEvent("phaser-loading-start", {
          detail: { type: "level_assets", levelId: this.levelId },
        }),
      );
    }

    this.load.on("progress", (value: number) => {
      window.dispatchEvent(
        new CustomEvent("phaser-loading-progress", {
          detail: { progress: Math.round(value * 100) },
        }),
      );
    });

    this.load.on("loaderror", (file: Phaser.Loader.File) => {
      window.dispatchEvent(
        new CustomEvent("phaser-loading-error", {
          detail: { stage: "asset_load", key: file.key },
        }),
      );
    });

    this.load.setPath("assets/");
    Player.preload(this);
    Npc.preload(this);
    Elevator.preload(this);
    Laser.preload(this);
    EffectsManager.preload(this);

    // Preload global SFX assets (footsteps, climb, jump, drag, etc.)
    loadGlobalAudio(this);
    loadLevelAudio(this, this.levelId);

    this.load.tilemapTiledJSON(this.levelDef.map.key, this.levelDef.map.json);
    this.load.image(this.levelDef.map.tileset, this.levelDef.map.tilesetImg);
    this.preloadMapImages();

    const levelAssets = LEVEL_ASSETS[this.levelId];
    for (const asset of [
      ...(levelAssets?.OTHERS ?? []),
      ...(levelAssets?.COLLECTIBLES ?? []),
      ...GLOBAL_ASSETS,
    ]) {
      if ("frameWidth" in asset && "frameHeight" in asset) {
        this.load.spritesheet(asset.key, asset.path, {
          frameWidth: asset.frameWidth as number,
          frameHeight: asset.frameHeight as number,
        });
      } else {
        this.load.image(asset.key, asset.path);
      }
    }

    this.levelDef.data.collectibles.forEach((path, index) => {
      this.load.json(`${this.levelId}__collectibles_${index}`, path);
    });
    for (const [name, path] of Object.entries(
      this.levelDef.data.repairs ?? {},
    )) {
      this.load.json(`${this.levelId}__repair_${name}`, path);
    }
    for (const [target, paths] of Object.entries(
      this.levelDef.data.aiChat ?? {},
    )) {
      for (const [name, path] of Object.entries(paths)) {
        this.load.json(`${this.levelId}__chat_${target}_${name}`, path);
      }
    }
    (this.levelDef.data.floorPuzzles ?? []).forEach((path, index) => {
      this.load.json(`${this.levelId}__floor_${index}`, path);
    });
    if (this.levelDef.data.contextBlocks) {
      this.load.json(
        `${this.levelId}__context_blocks`,
        this.levelDef.data.contextBlocks,
      );
    }
  }

  /**
   * Queues the textures of the map's `Image`, `Badge` and `MovingPlatform`
   * objects. They are listed in the map JSON, so they load once it arrives.
   * A map already in the cache loaded them on its first visit.
   */
  private preloadMapImages() {
    const { key, json } = this.levelDef.map;
    const queue = (data: {
      layers?: {
        name?: string;
        objects?: Phaser.Types.Tilemaps.TiledObject[];
      }[];
    }) => {
      for (const image of [
        ...parseMapImages(data.layers ?? [], json),
        ...parsePlatformImages(data.layers ?? [], json),
      ]) {
        if (!this.textures.exists(image.textureKey)) {
          this.load.image(image.textureKey, image.path);
        }
      }
      for (const spot of parseMapBadges(data.layers ?? [])) {
        const badge = BADGE_CATALOG.find((b) => b.id === spot.badgeId);
        if (!badge) {
          console.warn(`[Game] Badge "${spot.badgeId}" is not in the catalog`);
          continue;
        }
        if (!this.textures.exists(spot.textureKey)) {
          this.load.image(spot.textureKey, badgeIconPath(badge.icon_key));
        }
      }
    };

    const cached = this.cache.tilemap.get(key);
    if (cached) {
      queue(cached.data);
    } else {
      this.load.once(
        `filecomplete-tilemapJSON-${key}`,
        (_key: string, _type: string, data: Parameters<typeof queue>[0]) =>
          queue(data),
      );
    }
  }

  /** Draws the map's `Image` objects at their rectangle in the tilemap. */
  private createMapImages(images: MapImageSpot[]) {
    for (const spot of images) {
      if (!this.textures.exists(spot.textureKey)) continue;

      const sized = spot.width > 0 && spot.height > 0;
      const width = spot.width * this.mapScale;
      // A sized image scales its art by a fraction, so it takes the smooth
      // copy. Without a size it scales by the whole map scale, which nearest
      // filtering draws evenly.
      const image = this.add
        .image(
          Math.round(spot.x * this.mapScale),
          Math.round(spot.y * this.mapScale),
          sized
            ? this.smoothScaledTexture(spot.textureKey, width)
            : spot.textureKey,
        )
        .setOrigin(0, 0)
        .setAngle(spot.rotation);
      if (sized) {
        image.setDisplaySize(width, spot.height * this.mapScale);
      } else {
        image.setScale(this.mapScale);
      }
      if (spot.depth !== undefined) image.setDepth(spot.depth);
    }
  }

  /** Draws the icon of each map `Badge` whose badge the player unlocked. */
  private createMapBadges(unlockedIds: readonly string[]) {
    for (const spot of this.mapBadges) {
      if (!isBadgeShown(spot.badgeId, unlockedIds, TEMP_SHOW_ALL_BADGES)) {
        continue;
      }
      this.addBadgeImage(spot);
    }
  }

  /**
   * Draws a light gray silhouette of each map `Badge`, so every slot shows
   * before its badge is unlocked. The icon of an unlocked badge is drawn over
   * it at the same spot, with the same alpha, so it covers the silhouette.
   */
  private createBadgeSilhouettes(spots: MapBadgeSpot[]) {
    for (const spot of spots) {
      this.addBadgeImage(spot)
        ?.setTint(BADGE_SILHOUETTE_COLOR)
        .setTintMode(Phaser.TintModes.FILL);
    }
  }

  /**
   * Adds the art of a map `Badge` at its spot, sized to the spot and lit like
   * the room. Returns null when the texture did not load.
   */
  private addBadgeImage(spot: MapBadgeSpot): Phaser.GameObjects.Image | null {
    if (!this.textures.exists(spot.textureKey)) return null;

    const width = spot.width * this.mapScale;
    const height = spot.height * this.mapScale;
    const image = this.add
      .image(
        Math.round(spot.x * this.mapScale),
        Math.round(spot.y * this.mapScale),
        this.smoothScaledTexture(spot.textureKey, width),
      )
      .setOrigin(0, 0)
      .setDisplaySize(width, height);
    // Called after setupLighting lit the scene's objects, so the badges take
    // the lights here and darken with the room.
    if (this.renderer.type === WEBGL) image.setLighting(true);
    return image;
  }

  /**
   * A copy of `key` for art the map scales by a fraction, like the badges on
   * the board and the controls sign. The game's nearest filter would round
   * each pixel of that art to an uneven number of screen px, a rounding that
   * changes as the camera moves. The copy grows the art by a whole factor
   * without smoothing, then draws with linear filtering, so edges stay sharp
   * and the art holds still. Made once per game, since textures outlive the
   * scene.
   */
  private smoothScaledTexture(key: string, displayWidth: number): string {
    const smoothKey = `${key}:smooth`;
    if (this.textures.exists(smoothKey)) return smoothKey;
    const source = this.textures.get(key).getSourceImage();
    if (
      !(source instanceof HTMLImageElement) &&
      !(source instanceof HTMLCanvasElement)
    ) {
      return key;
    }
    const factor = Math.max(1, Math.ceil(displayWidth / source.width));
    const canvas = this.textures.createCanvas(
      smoothKey,
      source.width * factor,
      source.height * factor,
    );
    if (!canvas) return key;
    const context = canvas.getContext();
    context.imageSmoothingEnabled = false;
    context.drawImage(source, 0, 0, canvas.width, canvas.height);
    canvas.refresh();
    canvas.setFilter(Phaser.Textures.FilterMode.LINEAR);
    return smoothKey;
  }

  private processModularData() {
    processModularData(this.levelDef, this.contentData, (key) =>
      this.cache.json.get(`${this.levelId}__${key}`),
    );
  }

  /**
   * Parses the repair terminal texts loaded in preload. Invalid content
   * leaves the terminals inactive instead of breaking the level.
   */
  private loadRepairContent() {
    useGameUIStore.getState().resetRepairs();
    const paths = this.levelDef.data.repairs;
    if (!paths) return;

    const raw = (name: string) =>
      this.cache.json.get(`${this.levelId}__repair_${name}`);
    const result = parseRepairContent({
      frame: raw("frame"),
      sources: raw("sources"),
      prompt: raw("prompt"),
      grounding: raw("grounding"),
      verification: raw("verification"),
      supervision: raw("supervision"),
      // A block terminal is read only where the level declares its file, so
      // a declared file that fails to load still counts as an error.
      ...(paths.context && { context: raw("context") }),
      ...(paths.ambiguity && { ambiguity: raw("ambiguity") }),
      ...(paths.protocol && { protocol: raw("protocol") }),
    });

    if (result.ok) {
      this.repairContent = result.content;
    } else {
      console.error("[Game] Invalid repair content:", result.errors);
    }
  }

  /**
   * Parses the conversations loaded in preload, one per level the computer
   * leads to. Invalid content leaves the computer leading to that level
   * without the conversation.
   */
  private loadAiChat() {
    for (const target of Object.keys(this.levelDef.data.aiChat ?? {})) {
      const raw = (name: string) =>
        this.cache.json.get(`${this.levelId}__chat_${target}_${name}`);
      const result = parseAiChat({
        frame: raw("frame"),
        chat: raw("chat"),
        sources: raw("sources"),
        calls: raw("calls"),
      });

      if (result.ok) {
        this.aiChats.set(target, result.content);
      } else {
        console.error(
          `[Game] Invalid AI chat content for ${target}:`,
          result.errors,
        );
      }
    }
  }

  /**
   * Parses the floor puzzle texts loaded in preload. A floor whose JSON is
   * invalid plays without its puzzle, so its terminal stays a regular open
   * repair.
   */
  private loadFloorContent() {
    this.floorContents = (this.levelDef.data.floorPuzzles ?? []).flatMap(
      (_, index) => {
        const result = parseFloorContent(
          this.cache.json.get(`${this.levelId}__floor_${index}`),
        );
        if (result.ok) return [result.content];
        console.error("[Game] Invalid floor puzzle content:", result.errors);
        return [];
      },
    );
  }

  create() {
    window.dispatchEvent(new CustomEvent("phaser-loading-complete"));

    this.processModularData();
    this.loadRepairContent();
    this.loadFloorContent();
    this.loadAiChat();
    this.effects = new EffectsManager(this);
    this.createAnimations();

    // Initialize audio manager with this scene
    AudioManager.init(this);

    const map = this.make.tilemap({
      key: this.levelDef.map.key,
      tileWidth: 16,
      tileHeight: 16,
    });

    let mapData: MapData | null = null;
    const tileset = map.addTilesetImage(
      this.levelDef.map.tilesetName,
      this.levelDef.map.tileset,
    );

    if (tileset) {
      mapData = TiledMapLoader.loadMap(this, map, tileset, this.mapScale);
      this.stairsLayer = mapData.tileLayers.Stairs || null;
      this.createMapImages(
        parseMapImages(
          Object.values(mapData.objectLayers),
          this.levelDef.map.json,
        ),
      );
      this.mapBadges = parseMapBadges(Object.values(mapData.objectLayers));
    }

    this.questManager = new QuestManager(MissionRequirements);
    // The HUD missions belong to the level. The office the archive leads
    // back to has none, and a new run hands them out again.
    useGameUIStore.getState().setMissions([]);
    this.scoreManager = new ScoreManager({
      levelId: this.levelId,
      floors: this.floorContents.map(floorRubric),
    });

    this.progressionManager = new ProgressionManager();

    this.progressionManager.on(
      ProgressionEvents.PROGRESSION_UPDATED,
      (state: UserProgressState) => {
        EventBus.emit("progression:updated", state);
      },
    );

    this.registry.set("scoreManager", this.scoreManager);

    let lastTotalQuarters = this.scoreManager.getPayload().totalQuarters || 0;

    this.scoreManager.on(
      ScoringEvents.SCORE_UPDATED,
      (payload: ScoringPayload) => {
        const previousStars = Math.floor(lastTotalQuarters / 4);
        const currentStars = Math.floor(payload.totalQuarters / 4);

        // A new star plays only its own sound. Other gains play the score one.
        if (currentStars > previousStars) {
          this.effects.playScoreFeedback(this.player.x, this.player.y);
        } else if (payload.totalQuarters > lastTotalQuarters) {
          AudioManager.playSfx("sfx.score.gained");
        }
        lastTotalQuarters = payload.totalQuarters;

        const stars = Number.isFinite(payload.totalStars)
          ? Math.max(0, payload.totalStars)
          : 0;
        EventBus.emit("player:stars-changed", {
          current: stars,
          total: this.scoreManager.getMaxStars(),
          score: payload.totalQuarters,
        });
      },
    );

    this.levelManager = new LevelManager(
      this,
      this.questManager,
      this.effects,
      this.levelDef.maxStars,
    );

    this.setupEvents();

    this.objectLayerProcessor = new ObjectLayerProcessor();
    this.objectLayerProcessor.registerFactory(
      MOVING_PLATFORM.TYPE,
      new MovingPlatformFactory(this.levelDef.map.json),
    );
    this.objectLayerProcessor.registerFactory(LASER.TYPE, new LaserFactory());
    this.placeholderSystem = new PlaceholderSystem(this);

    const missionDefs: Record<string, MissionDef> = {};
    for (const missionId of this.levelDef.activeMissions || []) {
      const def = MissionRegistry[missionId];
      if (def) missionDefs[missionId] = def;
    }

    this.scene.launch(SceneNames.UI, {
      questManager: this.questManager,
      missionDefs,
      placeholderSystem: this.placeholderSystem,
    });
    this.scene.bringToTop(SceneNames.UI);

    this.collectibleSystem = new CollectibleSystem(
      this,
      this.mapScale,
      this.effects,
    );

    const actorId = (this.registry.get("userId") as string | undefined) ?? null;
    this.persistenceBridge = new PersistenceBridge(
      actorId,
      this.scoreManager,
      this.progressionManager,
      this.collectibleSystem,
      this.questManager,
      this.levelId,
    );

    this.badgeSystem = new BadgeSystem(
      this,
      this.persistenceBridge.persistence,
    );
    // Unlocked badges come from storage, so the board fills in once they load.
    void this.badgeSystem.initialize().then(() => {
      this.createMapBadges(this.badgeSystem.getUnlockedBadgeIds());
    });

    // The saved progress decides how the office opens, so the opening waits
    // for it. It comes from localStorage, long before the loading screen goes.
    const progressionLoaded = this.persistenceBridge.initializeProgression();
    void this.persistenceBridge.initializeCollectibles().then(() => {
      const collectedIds = new Set(
        this.collectibleSystem
          .getCollectedCollectibles()
          .map((c) => c.collectibleId),
      );
      EventBus.emit("collectible:collectibles-sync", {
        entries: this.buildCollectibleEntries(collectedIds),
      });
    });

    this.registry.set("currentLevelId", this.levelId);
    this.registry.set("currentLevelNumber", this.levelDef.levelNumber);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.progressionManager?.removeAllListeners(
        ProgressionEvents.PROGRESSION_UPDATED,
      );
    });

    this.mechanicsManager = new MechanicsManager();

    if (mapData) {
      // Before the entities: a pushable placeholder joins the draggables.
      const placeholderLayer =
        mapData.objectLayers.PlaceHolder ||
        mapData.objectLayers.placeholder ||
        mapData.objectLayers.Placeholder;

      if (placeholderLayer) {
        this.placeholderSystem.registerAllFromLayer(placeholderLayer);
      }

      // Before the entities: a floor's chips join the carryables, so they
      // get the player's pickup, the ground colliders and the E hint.
      this.createFloorPuzzles(Object.values(mapData.objectLayers));

      this.createEntities(mapData, map.tileHeight);
      this.setupCollisions(mapData.colliders, mapData.oneWayColliders);
      // After the tile colliders: a platform stops against Marli once the
      // tiles flag her as blocked.
      if (this.movingPlatforms.length > 0) {
        new MovingPlatformSystem(this, this.movingPlatforms, this.player);
      }
      this.createLaserSystem(mapData);
      this.createWeightButtons(mapData);

      // After the entities: Maria is the map's NPC, the elevators that ask
      // for tokens need the portals, and the portals lock.
      this.createMariaGuide(Object.values(mapData.objectLayers));
      // After the lasers and Maria, whom it sends away. Before the lighting,
      // so the boss and its switches are lit like the rest of the map.
      this.createBossFight(mapData);
      this.floorLines = floorLines(
        this.portals.map((portal) => ({
          floor: portal.floor,
          floorY: portal.elevatorFloorY,
        })),
      );
      this.createAiTokens(mapData);
      this.lockPortalsUntilRepair();
      this.createContextBlocks(mapData);

      this.hintKeySystem = new HintKeySystem(this);

      this.tutorialSystem = new TutorialSystem(this);
      const tutorialLayer =
        mapData.objectLayers.Tutorial || mapData.objectLayers.tutorial;
      if (tutorialLayer) {
        this.tutorialSystem.registerFromLayer(tutorialLayer, this.mapScale);
      }

      // Hides the computer's hint while the terminal is open or the scene
      // fades out to the next level.
      const isTransitionIdle = () =>
        this.pendingLevelId === null && !this.isLevelChoiceOpen;
      const player = this.player;

      this.hintKeySystem.registerItems([
        ...this.draggableItems.map((item) => ({
          get x() {
            return item.x;
          },
          get y() {
            return item.y;
          },
          get interactionY() {
            return item.y;
          },
          get displayHeight() {
            return item.displayHeight;
          },
          get active() {
            return (
              item.active && !item.isGrabbed && item.input?.enabled !== false
            );
          },
          interactionDistance: PLAYER_MOVEMENT.GRAB_DISTANCE,
        })),
        ...this.carryableItems.map((item) => ({
          get x() {
            return item.x;
          },
          get y() {
            return item.y;
          },
          get interactionY() {
            return item.y;
          },
          get displayHeight() {
            return item.displayHeight;
          },
          get active() {
            return (
              item.active && !item.isCarried && item.input?.enabled !== false
            );
          },
          interactionDistance: 150,
        })),
        ...this.npcs.map((npc) => ({
          get x() {
            return npc.x;
          },
          get y() {
            return npc.y;
          },
          get interactionY() {
            return npc.y + npc.displayHeight / 2;
          },
          get displayHeight() {
            return npc.displayHeight;
          },
          get hintY() {
            return npc.y - npc.displayHeight / 2;
          },
          get active() {
            return npc.active && npc.isAvailable();
          },
          interactionDistance: 130,
        })),
        ...this.collectibleSystem.getAllCollectibles().map((c) => ({
          get x() {
            return c.sprite.x;
          },
          get y() {
            return c.sprite.y;
          },
          get interactionY() {
            return c.sprite.y;
          },
          get displayHeight() {
            return c.sprite.displayHeight;
          },
          get active() {
            return !c.isCollected;
          },
          interactionDistance: 130,
        })),
        ...this.portals.map((portal) => ({
          get x() {
            return portal.x;
          },
          get y() {
            return portal.y;
          },
          get interactionY() {
            return portal.y;
          },
          get displayHeight() {
            return portal.height;
          },
          get active() {
            return portal.active && !portal.busy;
          },
          interactionDistance: 130,
        })),
        ...this.placeholderSystem.getAll().flatMap((p) => {
          const kind = getRepairKind(p.id);
          return kind ? [this.repairHintTarget(p, kind)] : [];
        }),
        ...this.floorPuzzles.flatMap((puzzle) => puzzle.hintTargets()),
        ...(this.bossSystem?.hintTargets() ?? []),
        ...(this.contextBlocks?.hintTargets() ?? []),
        ...this.levelTransitions.map((spot) => ({
          x: spot.x,
          y: spot.top,
          interactionY: spot.bottom,
          displayHeight: spot.bottom - spot.top,
          hintY: spot.top,
          get active() {
            return isTransitionIdle();
          },
          interactionDistance: LEVEL_TRANSITION_RANGE,
        })),
        // Marli reaches the board from anywhere along it, and the hint key
        // stays over its middle, above the badges.
        ...this.badgeBoards.map((spot) => ({
          get x() {
            return boardReachX(spot, player.x);
          },
          y: spot.top,
          interactionY: spot.bottom,
          displayHeight: spot.bottom - spot.top,
          hintX: spot.x,
          hintY: spot.top,
          get active() {
            return isTransitionIdle();
          },
          interactionDistance: BADGE_BOARD_RANGE,
        })),
      ]);

      // The office has no missions, so it is not a step of the progression.
      if (this.levelDef.activeMissions.length > 0) {
        analytics.start({ level_id: this.levelId, step: "level" });
      }
    }
    this.setupCameras(map);

    this.onSceneEvent(
      GameEvents.INFO_COLLECTED,
      (payload: string | { infoKey: string; missionId?: string }) => {
        const infoKey = typeof payload === "string" ? payload : payload.infoKey;
        this.questManager.collectInfo(infoKey);

        if (typeof payload === "object" && infoKey.startsWith("collectible_")) {
          const collectibleId = infoKey.slice("collectible_".length);
          if (collectibleId && this.progressionManager) {
            this.progressionManager.recordClueUnlocked(
              collectibleId,
              this.levelId,
            );
          }
          void this.persistenceBridge.saveCollectibles();
        }
      },
    );

    this.onSceneEvent(GameEvents.MISSION_PROGRESS_CHANGED, () => {
      for (const missionId of this.startedMissions()) {
        if (!MissionRegistry[missionId]) continue;
        const steps = MissionRegistry[missionId]?.steps || [];
        EventBus.emit("quest:progress-changed", {
          missionId,
          missionTitle: MissionRegistry[missionId]?.title || "",
          collectedInfos: this.questManager.getCollectedInfos(missionId),
          totalSteps: steps.length,
          steps,
          stepProgress: this.getMissionStepProgress(missionId),
        });
      }
    });

    this.questManager.on("info-collected", () => {
      this.events.emit(GameEvents.MISSION_PROGRESS_CHANGED);
    });

    this.questManager.on(
      "status-changed",
      (data: { missionId: string; status: QuestStatus }) => {
        this.events.emit(GameEvents.MISSION_STATUS_CHANGED);
        // A mission Maria just handed out shows up in the HUD.
        this.events.emit(GameEvents.MISSION_PROGRESS_CHANGED);

        if (this.levelDef.activeMissions?.includes(data.missionId)) {
          EventBus.emit("quest:mission-status-changed", {
            missionId: data.missionId,
            status:
              data.status === QuestStatus.COMPLETED ? "completed" : "accepted",
          });
        }

        if (data.status === QuestStatus.COMPLETED) {
          this.completeLevelIfAllMissionsDone();
        }
      },
    );

    const userId = this.registry.get("userId") as string | undefined;
    EventBus.emit("game:ready", { userId: userId || "" });

    const initialPayload = this.scoreManager.getPayload();
    const initialStars = Number.isFinite(initialPayload.totalStars)
      ? Math.max(0, initialPayload.totalStars)
      : 0;
    EventBus.emit("player:stars-changed", {
      current: initialStars,
      total: this.scoreManager.getMaxStars(),
      score: initialPayload.totalQuarters,
    });

    EventBus.emit("collectible:collectibles-sync", {
      entries: this.buildCollectibleEntries(new Set()),
    });

    const isPhase = this.levelId !== START_LEVEL_ID;
    useGameUIStore.getState().setIsPhase(isPhase);
    EventBus.emit("level:started", { levelId: this.levelId, isPhase });
    EventBus.emit("game:started", undefined);

    // Maria hands the missions out one by one. Without her, they start
    // with the level. Each one reaches the HUD as it starts.
    if (!this.mariaGuide) {
      for (const missionId of this.levelDef.activeMissions || []) {
        this.questManager.setStatus(missionId, QuestStatus.COLLECTING);
      }
    }

    this.onEventBus("game:pause-requested", () => {
      this.scene.pause(SceneNames.GAME);
      this.scene.pause(SceneNames.UI);
    });

    this.onEventBus("game:resume-requested", () => {
      this.scene.resume(SceneNames.GAME);
      this.scene.resume(SceneNames.UI);
    });

    this.setupRepairEvents();
    this.setupLevelTransitionEvents();
    this.setupLevelChoiceEvents();
    this.setupLevelResultEvents();
    this.setupBadgeGalleryEvents();
    this.setupPauseEvents();
    this.setupMissionClock();
    this.setupBackpackEvents();

    this.onSceneEvent(
      GameEvents.TUTORIAL_SHOWN,
      (data: { tutorialId: string; blockMovement: boolean }) => {
        this.isDialogueOpen = data.blockMovement;
        this.tutorialSetDialogueOpen = data.blockMovement;
        this.isTutorialBlocking = data.blockMovement;
        if (this.player) {
          this.player.isInDialogue = data.blockMovement;
          this.player.isTutorialActive = true;
          if (data.blockMovement) {
            this.player.setVelocity(0, 0);
          }
        }
      },
    );

    this.onSceneEvent(
      GameEvents.TUTORIAL_DISMISSED,
      (_data: { tutorialId: string }) => {
        this.isTutorialBlocking = false;
        if (this.tutorialSetDialogueOpen) {
          this.isDialogueOpen = false;
          this.tutorialSetDialogueOpen = false;
        }
        if (this.player) {
          this.player.isTutorialActive = false;
          this.checkDialogState();
        }
      },
    );

    this.setupLighting();
    this.createBadgeSilhouettes(this.mapBadges);
    this.blackout = 0;
    this.mapLights = mapData
      ? new MapLightSet(
          this,
          parseMapLights(mapData.objectLayers, this.mapScale),
        )
      : null;
    // The floor the player goes to lights up before the camera pans there.
    // The floor they left goes dark once they are out of the portal.
    this.onSceneEvent(GameEvents.PORTAL_ENTERED, (from: Portal, to: Portal) =>
      this.showFloorLights(from.floor, to.floor),
    );
    this.onSceneEvent(GameEvents.PORTAL_EXITED, (portal: Portal) =>
      this.showFloorLights(portal.floor),
    );
    this.applyDevStartFloor();
    this.showStartFloorLights();
    this.installTestApi(mapData ? Object.values(mapData.objectLayers) : []);
    const scene = this.sys;
    void progressionLoaded.then(() => {
      // A restart in between shuts this run of the scene down.
      if (this.sys !== scene || !scene.isActive()) return;
      this.aiTokens?.setCarried(this.carriedAiTokens());
      this.markFinishedFromSave();
      this.startOpening();
    });
  }

  /**
   * Starts the level's music, its intro video and Rodrigo's call, once the
   * saved progress is known.
   */
  private startOpening() {
    this.applyStoryAmbient();
    this.introVideoPending = this.openIntroVideo();
    if (this.introVideoPending) {
      this.onEventBus("cutscene:complete", () => {
        this.resumeAudioContext();
        this.playLevelMusic();
      });
    } else {
      this.playLevelMusic();
    }
    this.scheduleRodrigoCall();
  }

  /**
   * The AI tokens this level starts with: the saved balance of the level
   * before it in the story. The first level starts with none.
   */
  private carriedAiTokens(): number {
    const previous = previousLevelOf(
      this.levelId,
      Object.keys(LEVEL_REGISTRY),
      nextLevelOf,
    );
    return previous ? this.progressionManager.aiTokenBalance(previous) : 0;
  }

  /** Whether a level is done, in this run or in the saved progress. */
  private isLevelCompleted(levelId: string): boolean {
    return (
      Boolean(this.registry.get(levelCompletedStat(levelId))) ||
      levelId in this.progressionManager.getState().completedLevels
    );
  }

  /**
   * Saves from before the game-finished mark have the last debriefing of a
   * computer's chain heard, but no mark. Sets it once, so the computer keeps
   * offering the level choice.
   */
  private markFinishedFromSave() {
    if (this.progressionManager.isGameFinished()) return;
    const heard = this.levelTransitions.some((spot) => {
      const last = levelChain(spot.targetLevelId, nextLevelOf).at(-1);
      return (
        last !== undefined && this.progressionManager.hasHeardDebriefing(last)
      );
    });
    if (!heard) return;
    this.progressionManager.markGameFinished();
    void this.persistenceBridge.saveProgress();
  }

  /**
   * Whether the first level a computer leads to is done. The story then
   * moved past the opening video and Rodrigo's briefing.
   */
  private isOpeningDone(): boolean {
    return this.levelTransitions.some((spot) =>
      this.isLevelCompleted(spot.targetLevelId),
    );
  }

  /**
   * The video holds every key, so the page's own unlock of the game audio
   * never hears one. The skip, or the end of a video that played with sound,
   * comes after a user gesture, so the context may resume now.
   */
  private resumeAudioContext() {
    const sound = this.sound as Phaser.Sound.WebAudioSoundManager;
    if (sound.context?.state === "suspended") void sound.context.resume();
  }

  private playLevelMusic() {
    const music = getLevelAudioManifest(this.levelId)?.music;
    if (music) {
      AudioManager.playMusic(music.key, LEVEL_MUSIC_FADE_IN_MS);
    }
  }

  /**
   * Readies the level's intro video behind the loading screen, so it shows
   * the moment the screen goes. It plays once per run, on the first load:
   * never after the circle opens or on a return from a level. Returns
   * whether it will play.
   */
  private openIntroVideo(): boolean {
    const src = this.levelDef.introVideo;
    if (!src || this.irisOpenOnCreate || this.returnFromLevelId) return false;
    if (this.isOpeningDone()) return false;
    if (this.registry.get(INTRO_VIDEO_PLAYED_KEY)) return false;
    this.registry.set(INTRO_VIDEO_PLAYED_KEY, true);

    this.openCutscene(src, { showFreeLabel: true });

    let waiting = true;
    this.onEventBus("loading:hidden", () => {
      if (!waiting) return;
      waiting = false;
      this.playCutscene();
    });
    return true;
  }

  /**
   * Mounts the full-screen player with a video under `assets/`. The video
   * waits for `playCutscene`, so it can buffer before it shows.
   */
  private openCutscene(
    src: string,
    options: Pick<CutsceneData, "showFreeLabel"> = {},
  ) {
    const cutscene: CutsceneData = {
      src: `/assets/${src}`,
      muted: AudioManager.isMuted(),
      ...options,
    };
    useGameUIStore.getState().openCutscene(cutscene);
    EventBus.emit("cutscene:open", cutscene);
  }

  private playCutscene() {
    useGameUIStore.getState().playCutscene();
    EventBus.emit("cutscene:play", undefined);
  }

  /**
   * Plays a video in the middle of a call, over the level. The level's
   * music stops while the video plays, and the call's dialogue stays off
   * screen. Once the video ends, is skipped or fails to load, the game holds
   * for a beat and the lights change to the video's `ambientAfter`. Then the
   * dialogue and the music come back, and `onEnd` runs.
   */
  private playCallVideo(video: CallVideo, onEnd?: () => void) {
    // Held before the player closes, so the next line never flashes.
    useDialogueStore.getState().setDialogueHeld(true);
    this.playVideo(video.src, () => {
      this.time.delayedCall(CALL_VIDEO_BEAT_MS, () => {
        // A dimmed office stays silent: its ambience does not come back.
        const dims = video.ambientAfter !== undefined;
        const resume = () => {
          useDialogueStore.getState().setDialogueHeld(false);
          if (!dims) this.playLevelMusic();
          onEnd?.();
        };
        if (video.ambientAfter === undefined) {
          resume();
          return;
        }
        this.registry.set(STORY_AMBIENT_KEY, video.ambientAfter);
        // The ambience stops as the lights dim.
        AudioManager.stopMusic();
        this.fadeStoryAmbient(video.ambientAfter, resume);
      });
    });
  }

  /**
   * Plays a video under `assets/` over the level, with the level's music
   * stopped. `onEnd` runs once the video ends, is skipped or fails to load.
   * The music stays off: `onEnd` brings it back when it should.
   */
  private playVideo(src: string, onEnd: () => void) {
    // No fade: a skip or a load error can end the video at once, and music
    // that starts while the old one still fades destroys a sound mid-tween.
    AudioManager.stopMusic();
    this.openCutscene(src);
    this.playCutscene();

    let waiting = true;
    this.onEventBus("cutscene:complete", () => {
      if (!waiting) return;
      waiting = false;
      this.resumeAudioContext();
      onEnd();
    });
  }

  private setAmbient(color: number) {
    this.ambientColor = color;
    if (this.renderer.type === WEBGL) this.lights.setAmbientColor(color);
  }

  private setBlackout(amount: number) {
    this.blackout = amount;
    this.mapLights?.setBlackout(amount);
  }

  /**
   * The blackout lights, like the office computer's, shine while the story
   * keeps the room darker than the level's own light: 1 for a darker
   * `color`, else 0. Back from Fase 2 the office is lit again, so they go
   * out.
   */
  private blackoutFor(color: number) {
    const base = this.levelDef.ambientColor ?? DEFAULT_AMBIENT_COLOR;
    return luma(color) < luma(base) ? 1 : 0;
  }

  /** Blends into a story light, with the blackout lights following it. */
  private fadeStoryAmbient(color: number, onDone: () => void) {
    const from = this.blackout;
    const to = this.blackoutFor(color);
    this.fadeAmbient(color, CALL_VIDEO_DIM_MS, onDone, (t) =>
      this.setBlackout(from + (to - from) * t),
    );
  }

  /** Keeps a story light, with the blackout lights to match. */
  private setStoryAmbient(color: number) {
    this.setAmbient(color);
    this.setBlackout(this.blackoutFor(color));
  }

  /**
   * Blends the ambient light into `color`, then calls `onDone`. `onProgress`
   * gets how far the blend went, from 0 to 1, on every step.
   */
  private fadeAmbient(
    color: number,
    durationMs: number,
    onDone: () => void,
    onProgress?: (t: number) => void,
  ) {
    const from = Phaser.Display.Color.IntegerToColor(this.ambientColor);
    const to = Phaser.Display.Color.IntegerToColor(color);
    this.tweens.addCounter({
      from: 0,
      to: 100,
      duration: durationMs,
      onUpdate: (tween) => {
        const mix = Phaser.Display.Color.Interpolate.ColorWithColor(
          from,
          to,
          100,
          tween.getValue() ?? 0,
        );
        this.setAmbient(Phaser.Display.Color.GetColor(mix.r, mix.g, mix.b));
        onProgress?.((tween.getValue() ?? 0) / 100);
      },
      onComplete: () => {
        this.setAmbient(color);
        onProgress?.(1);
        onDone();
      },
    });
  }

  /**
   * Keeps the light a call's video left. A level's video changes the office
   * for good once the level is done and its call is past: later in the run,
   * on the way back from the next level, or after a reload.
   */
  private applyStoryAmbient() {
    const inRun = this.registry.get(STORY_AMBIENT_KEY) as number | undefined;
    if (inRun !== undefined) {
      this.setStoryAmbient(inRun);
      return;
    }
    for (const spot of this.levelTransitions) {
      for (const levelId of levelChain(spot.targetLevelId, nextLevelOf)) {
        const def = LEVEL_REGISTRY[levelId];
        const color =
          def?.debriefingVideo?.ambientAfter ?? def?.debriefingAmbient;
        if (color === undefined || !this.isLevelCompleted(levelId)) continue;
        // Back from that level, its call still has to play the video.
        if (this.returnFromLevelId === levelId) continue;
        this.setStoryAmbient(color);
      }
    }
  }

  /**
   * Rodrigo calls Marli as soon as the office shows: when the loading
   * screen goes away, once the intro video ends, or once the circle opens
   * after a level. He briefs her the first time, and calls about the report
   * once she is back from a level. The briefing plays once per run, kept in
   * the registry. Each level's debriefing plays once, and the save keeps the
   * mark, so a reload does not play it again. Skipping a call with ESC counts
   * as heard. A return never plays the briefing. Rodrigo has no place in the
   * map, so his lines show at the top.
   */
  private scheduleRodrigoCall() {
    const returnFrom = this.returnSpot ? this.returnFromLevelId : null;
    const { lines, video, ambient } = returnFrom
      ? {
          lines: this.aiChats.get(returnFrom)?.chat.debriefing,
          video: LEVEL_REGISTRY[returnFrom]?.debriefingVideo,
          ambient: LEVEL_REGISTRY[returnFrom]?.debriefingAmbient,
        }
      : { lines: this.isOpeningDone() ? undefined : this.briefingLines() };
    if (!lines) return;
    if (returnFrom) {
      if (this.progressionManager.hasHeardDebriefing(returnFrom)) return;
      this.progressionManager.markDebriefingHeard(returnFrom);
      // The last level of the story has no next one: its call ends the game.
      if (!nextLevelOf(returnFrom)) this.progressionManager.markGameFinished();
      void this.persistenceBridge.saveProgress();
    } else {
      if (this.registry.get(BRIEFING_PLAYED_KEY)) return;
      this.registry.set(BRIEFING_PLAYED_KEY, true);
    }

    // The call after the last level is the end of the story: the credits
    // roll once she hangs up.
    const onDone =
      returnFrom && !nextLevelOf(returnFrom)
        ? () => this.openEndingCredits()
        : undefined;

    // Keys reach the game behind the loading screen, so Marli waits for the
    // call from the start.
    this.player.isHeld = true;

    if (this.irisOpenOnCreate) {
      this.time.delayedCall(LEVEL_TRANSITION_IRIS_MS, () =>
        this.callMarli(lines, video, ambient, onDone),
      );
      return;
    }
    let waiting = true;
    this.onEventBus(
      this.introVideoPending ? "cutscene:complete" : "loading:hidden",
      () => {
        if (!waiting) return;
        waiting = false;
        this.callMarli(lines, video, ambient, onDone);
      },
    );
  }

  /**
   * Marli's phone rings until she answers it. Rodrigo's lines play while
   * she keeps it at her ear, and she hangs up once they end or ESC skips
   * them. She moves again after she puts the phone away. A call with a
   * video plays it once the lines move past the video's line. When ESC ends
   * the call before that, the video plays right away, and she hangs up
   * after it. `onDone` runs once she has put the phone away.
   */
  private callMarli(
    lines: DialogueLine[],
    video?: CallVideo,
    ambient?: number,
    onDone?: () => void,
  ) {
    this.player.ringPhone();
    this.time.delayedCall(PHONE_RING_MS, () =>
      this.player.answerPhone(() => {
        // The lights of a call without a video change as Rodrigo speaks.
        if (ambient !== undefined && !video?.ambientAfter) {
          this.registry.set(STORY_AMBIENT_KEY, ambient);
          this.fadeStoryAmbient(ambient, () => {});
        }
        let videoPending = video !== undefined;
        const stopWatching = video
          ? this.watchDialogueLine(lines, video.afterLine, () => {
              videoPending = false;
              this.playCallVideo(video);
            })
          : undefined;
        // Only the end of this talk hangs up. The listener comes off with
        // the scene.
        let talking = true;
        this.onSceneEvent(GameEvents.DIALOGUE_ENDED, () => {
          if (!talking) return;
          talking = false;
          stopWatching?.();
          if (video && videoPending) {
            videoPending = false;
            this.playCallVideo(video, () => this.player.hangUpPhone(onDone));
            return;
          }
          this.player.hangUpPhone(onDone);
        });
        this.events.emit(
          GameEvents.SHOW_DIALOGUE_REQUEST,
          lines,
          undefined,
          null,
        );
      }),
    );
  }

  /**
   * Runs `onPast` once, when the dialogue of `lines` moves from line `index`
   * to the next one. The next line waits in the store while `onPast` covers
   * the game. The dialogue lives in the React store, so the scene follows
   * the store, as it does for the badge gallery. Returns a function that
   * stops watching. The scene also stops it on shutdown.
   */
  private watchDialogueLine(
    lines: DialogueLine[],
    index: number,
    onPast: () => void,
  ): () => void {
    const unsubscribe = useDialogueStore.subscribe((state, prev) => {
      if (state.dialogueLines !== lines) return;
      if (prev.dialogueCurrentLine !== index) return;
      if (state.dialogueCurrentLine !== index + 1) return;
      unsubscribe();
      onPast();
    });
    this.eventBusUnsubs.push(unsubscribe);
    return unsubscribe;
  }

  /**
   * Test hook `window.__desconfiaTest` for the browser tests. Production
   * never installs it. The scene removes it on shutdown, and a restart for
   * the next level installs it again.
   */
  private installTestApi(objectLayers: Phaser.Tilemaps.ObjectLayer[]) {
    if (typeof window === "undefined" || !testApiEnabled(env.client.env)) {
      return;
    }
    const tiled = objectLayers.flatMap((layer) =>
      layer.objects.flatMap((obj) => targetFromTiled(obj, this.mapScale) ?? []),
    );
    const api: DesconfiaTestApi = {
      placeMarli: (name) => this.placeMarliForTest(name, tiled),
      challengeAnswer: (floor) => this.puzzleForTest(floor).answerForDev(),
      solveChallenge: (floor) => this.solveChallengeForTest(floor),
      missionClockMs: () => this.missionClock?.remainingMs ?? null,
      skipMissionClock: (ms) => this.advanceMissionClock(ms, true),
      collectAiTokens: (count) => this.collectAiTokensForTest(count),
      ambientColor: () =>
        this.renderer.type === WEBGL ? this.ambientColor : null,
      levelChoice: () => this.levelChoiceForTest(),
      levelChoiceLayout: () => this.levelChoiceLayoutForTest(),
    };
    window.__desconfiaTest = api;
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      if (window.__desconfiaTest === api) delete window.__desconfiaTest;
    });
  }

  /**
   * Targets by Tiled name. A terminal stands on its interaction point,
   * which follows a kiosk docked on a charger.
   */
  private testTargets(tiled: readonly TestTarget[]): TestTarget[] {
    const terminals = this.placeholderSystem.getAll().map((placeholder) => ({
      name: placeholder.instanceId,
      ...this.placeholderSystem.getInteractionPoint(placeholder),
    }));
    const names = new Set(terminals.map((target) => target.name));
    return [...terminals, ...tiled.filter((target) => !names.has(target.name))];
  }

  /** The office computer's level choice, as the browser tests read it. */
  private levelChoiceForTest(): LevelChoiceSnapshot {
    const ui = this.scene.get(SceneNames.UI) as UIScene | null;
    return ui?.levelChoiceState() ?? { open: false, levelIds: [], cursor: 0 };
  }

  private levelChoiceLayoutForTest(): LevelChoiceLayout {
    const ui = this.scene.get(SceneNames.UI) as UIScene | null;
    return ui?.levelChoiceLayout() ?? { width: 0, height: 0, rows: [] };
  }

  private placeMarliForTest(
    name: string,
    tiled: readonly TestTarget[],
  ): Promise<void> {
    if (
      this.activeRepair ||
      this.isLevelTransitionOpen ||
      this.isLevelChoiceOpen
    ) {
      return Promise.reject(new Error("A panel is open"));
    }
    if (this.player.isInDialogue) {
      return Promise.reject(new Error("A dialogue is open"));
    }
    // Her keys stay off until she hangs up, so E would do nothing there.
    if (this.player.isOnPhone) {
      return Promise.reject(new Error("Marli is on the phone"));
    }
    let target: TestTarget;
    try {
      target = findTarget(name, this.testTargets(tiled));
    } catch (error) {
      return Promise.reject(error);
    }
    const { x, y } = standPoint(target);
    if (nearPortal(x, target, this.portals)) {
      return Promise.reject(new Error(`"${name}" is next to a portal`));
    }

    this.player.setPosition(x, y);
    const body = this.player.body as Phaser.Physics.Arcade.Body | null;
    body?.reset(x, y);
    // Sof-IA's talk waits for Marli to land, but a tutorial that opens as she
    // falls holds her in the air until it closes.
    return this.waitForTest(
      () => body?.blocked.down === true || this.player.isInDialogue,
      `Marli did not land next to "${name}"`,
    );
  }

  private collectAiTokensForTest(count: number): number {
    if (!this.aiTokens) throw new Error("This level has no AI tokens");
    return this.aiTokens.collectForTest(count);
  }

  private puzzleForTest(floor: number): FloorPuzzleSystem {
    const puzzle = this.floorPuzzles.find((entry) => entry.floor === floor);
    if (!puzzle) throw new Error(`No floor puzzle on floor ${floor}`);
    return puzzle;
  }

  private solveChallengeForTest(floor: number): Promise<void> {
    let puzzle: FloorPuzzleSystem;
    try {
      puzzle = this.puzzleForTest(floor);
    } catch (error) {
      return Promise.reject(error);
    }
    const missionId = puzzle.missionId;
    if (
      missionId &&
      this.questManager.getStatus(missionId) === QuestStatus.IDLE
    ) {
      this.questManager.setStatus(missionId, QuestStatus.COLLECTING);
    }
    puzzle.solveForDev();
    const terminal = this.placeholderSystem
      .getAll()
      .find((placeholder) => puzzle.ownsTerminal(placeholder.instanceId));
    return this.waitForTest(
      () => terminal !== undefined && !terminal.isLocked,
      `The terminal of floor ${floor} did not unlock`,
    );
  }

  /**
   * Resolves once `done` holds, checked every frame, or rejects after 3 s of
   * game time. Game time is what animations and physics see: a slow browser
   * caps each frame's delta, so it runs behind the wall clock.
   */
  private waitForTest(done: () => boolean, failure: string): Promise<void> {
    return new Promise((resolve, reject) => {
      let elapsed = 0;
      const check = (_time: number, delta: number) => {
        elapsed += delta;
        if (done()) {
          this.events.off(Phaser.Scenes.Events.POST_UPDATE, check);
          resolve();
        } else if (elapsed > 3000) {
          this.events.off(Phaser.Scenes.Events.POST_UPDATE, check);
          reject(new Error(failure));
        }
      };
      this.events.on(Phaser.Scenes.Events.POST_UPDATE, check);
    });
  }

  /**
   * Test shortcut `?andar=N`: the floors below N count as done without
   * errors, and Marli and Maria start on floor N. On floor 1 Marli stays
   * at the spawn point. Production never sets it.
   */
  private applyDevStartFloor() {
    const floor = takeDevStartFloor();
    if (floor === null || this.floorPuzzles.length === 0) return;

    // Maria stops listening, so the skipped floors do not move her around.
    this.mariaGuide?.destroy();
    const skipped = this.floorPuzzles.filter((puzzle) => puzzle.floor < floor);
    for (const puzzle of skipped) {
      if (puzzle.missionId) {
        this.questManager.setStatus(puzzle.missionId, QuestStatus.COLLECTING);
      }
      puzzle.skipForDev();
    }
    this.mariaGuide?.start(floor);

    const arrival =
      floor > 1
        ? this.portals.find((portal) => portal.floor === floor)
        : undefined;
    if (arrival) {
      // In front of the elevator, where a ride leaves the player.
      this.player.setPosition(arrival.x, arrival.y);
      (this.player.body as Phaser.Physics.Arcade.Body | null)?.reset(
        arrival.x,
        arrival.y,
      );
    }
    console.info(`[Game] Test shortcut: started on floor ${floor}`);
  }

  /**
   * Lights the floor the player starts on, the one of the portal nearest in
   * height. From then on, the portals switch the floor.
   */
  private showStartFloorLights() {
    const distance = (portal: Portal) => Math.abs(portal.y - this.player.y);
    const nearest = this.portals
      .filter((portal) => portal.floor !== undefined)
      .reduce<Portal | undefined>(
        (best, portal) =>
          !best || distance(portal) < distance(best) ? portal : best,
        undefined,
      );
    this.showFloorLights(nearest?.floor);
  }

  /** Keeps on only the map lights of these floors. Unknown floors count none. */
  private showFloorLights(...floors: (number | undefined)[]) {
    const known = floors.filter((floor) => floor !== undefined);
    if (known.length > 0) this.mapLights?.showFloors(known);
  }

  private buildCollectibleEntries(
    collectedIds: Set<string>,
  ): CollectiblesSyncData["entries"] {
    const entries: CollectiblesSyncData["entries"] = [];
    for (const [category, items] of Object.entries(
      this.contentData.collectibles,
    )) {
      for (const [id, data] of Object.entries(
        items as Record<string, CollectibleData>,
      )) {
        entries.push({
          id,
          name: data.metadata.title || id,
          category,
          collected: collectedIds.has(id),
          educational: data.educational,
          metadata: data.metadata,
        });
      }
    }
    return entries;
  }

  private setupLighting() {
    if (this.renderer.type !== WEBGL) return;

    this.lights.enable();
    this.setAmbient(this.levelDef.ambientColor ?? DEFAULT_AMBIENT_COLOR);

    this.children.list.forEach((obj) => {
      const lightingObj = obj as unknown as {
        setLighting?: (enable: boolean) => void;
      };
      if (typeof lightingObj.setLighting === "function") {
        lightingObj.setLighting(true);
      }
    });
  }

  private setupEvents() {
    this.onSceneEvent(GameEvents.DIALOGUE_STARTED, () => {
      this.isDialogueOpen = true;
      this.tutorialSetDialogueOpen = false;
      if (this.player) {
        this.player.isInDialogue = true;
        this.player.setVelocity(0, 0);
      }
      this.effects.setZoom(
        LayoutConfig.GAME.CAMERA.DIALOGUE_ZOOM,
        LayoutConfig.GAME.CAMERA.DIALOGUE_ZOOM_DURATION,
      );
      // The bubble opens right after this, and it reads the last sync to
      // point at the speaker on its first frame.
      this.syncDialogueCamera();
    });

    this.onSceneEvent(GameEvents.DIALOGUE_ENDED, () => {
      this.isDialogueOpen = false;
      this.effects.setZoom(
        LayoutConfig.GAME.CAMERA.DEFAULT_ZOOM,
        LayoutConfig.GAME.CAMERA.DIALOGUE_ZOOM_DURATION,
      );
      // ESC on Maria's farewell skips her lines, not the result.
      if (this.levelEnding === "farewell") this.openLevelResult();

      this.time.delayedCall(200, () => {
        this.checkDialogState();

        if (this.npcs) {
          for (const npc of this.npcs) {
            npc.playIdle();
          }
        }
      });
    });

    // The scene instance and its emitter survive scene restarts, so every
    // listener added through onSceneEvent, here or later in create, comes
    // off on SHUTDOWN. Otherwise it stacks up once per level played.
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.unsubscribeFromSceneEvents();
    });
  }

  private createAnimations() {
    Player.createAnims(this);
    Npc.createAnims(this);
    Elevator.createAnims(this);

    if (!this.anims.exists("star_anim")) {
      this.anims.create({
        key: "star_anim",
        frames: this.anims.generateFrameNumbers("star", {
          start: 0,
          end: 31,
        }),
        frameRate: 10,
        repeat: -1,
      });
    }
  }

  private createEntities(mapData: MapData, tileHeight: number) {
    this.npcs = MapManager.createNpcs(this, mapData, this.mapScale);
    this.portals = MapManager.createPortals(
      this,
      mapData,
      this.mapScale,
      tileHeight,
    );
    this.levelTransitions = parseLevelTransitions(
      mapData.objectLayers,
      this.mapScale,
    );
    this.badgeBoards = parseBadgeBoards(mapData.objectLayers, this.mapScale);

    let spawnX = PLAYER_SPAWN.X;
    let spawnY = PLAYER_SPAWN.Y;

    const spawnLayer = mapData.objectLayers.PlayerSpawn;
    if (spawnLayer?.objects) {
      const spawnPoint = spawnLayer.objects.find(
        (obj: Phaser.Types.Tilemaps.TiledObject) => obj.name === "SpawnPoint",
      );
      if (spawnPoint) {
        spawnX = (spawnPoint.x || 0) * this.mapScale;
        spawnY = (spawnPoint.y || 0) * this.mapScale;
      }
    }
    this.mapSpawn = { x: spawnX, y: spawnY };

    // Back from a level's result, Marli stands by the spot that led there,
    // on the spawn's floor.
    const returnFrom = this.returnFromLevelId;
    this.returnSpot = returnFrom
      ? (this.levelTransitions.find((spot) =>
          leadsTo(spot, returnFrom, nextLevelOf),
        ) ?? null)
      : null;
    if (this.returnSpot) {
      spawnX = this.returnSpot.x - RETURN_OFFSET_X;
    }

    this.player = new Player(this, spawnX, spawnY, PLAYER_SPAWN.TEXTURE);
    this.player.setDepth(20);
    if (this.stairsLayer) {
      this.player.stairsLayers.push(this.stairsLayer);
    }
    this.player.setCollisionLayers(mapData.colliders);

    for (const npc of this.npcs) {
      npc.setPlayerTracking(this.player);
    }

    for (const portal of this.portals) {
      portal.setPlayerTracking(this.player);
    }

    this.collectibleSystem.registerAllFromLayer(
      mapData.objectLayers.collectibles,
      this.contentData,
      this.player,
    );

    const createdItems = this.objectLayerProcessor.process(
      this,
      mapData,
      LayoutConfig.GAME.MAP_SCALE,
    );

    this.draggableItems = [
      ...createdItems.filter(
        (item): item is DraggableItem => item instanceof DraggableItem,
      ),
      ...this.placeholderSystem.getPushables(),
    ];
    this.carryableItems = [
      ...createdItems.filter(
        (item): item is CarryableItem => item instanceof CarryableItem,
      ),
      ...this.floorPuzzles.flatMap((puzzle) => puzzle.carryables()),
    ];
    this.movingPlatforms = createdItems.filter(
      (item): item is MovingPlatform => item instanceof MovingPlatform,
    );
    this.lasers = createdItems.filter(
      (item): item is Laser => item instanceof Laser,
    );
    this.player.setDraggableRegistry(this.draggableItems);
    this.player.setCarryableRegistry(this.carryableItems);

    Object.values(createdItems).forEach((item) => {
      if ("setPlayerTracking" in item) {
        const trackable = item as unknown as {
          setPlayerTracking: (p: Player) => void;
        };
        trackable.setPlayerTracking(this.player);
      }
    });

    this.player.on("interact-placeholder", () => {
      const transition = this.findNearbyTransition();
      if (transition) {
        this.openLevelTransition(transition);
        return;
      }
      if (this.findNearbyBoard()) {
        this.openBadgeBoard();
        return;
      }
      const floorInteraction = this.findFloorPuzzleInteraction();
      if (floorInteraction) {
        floorInteraction();
        return;
      }
      const nearby = this.findNearbyRepair();
      if (nearby) this.openRepair(nearby.placeholder.instanceId, nearby.kind);
    });

    this.player.on("item-interacted", (item: DraggableItem | CarryableItem) => {
      if (!this.itemsInteracted.has(item.itemId)) {
        this.itemsInteracted.add(item.itemId);

        const currentInspected = this.registry.get("objects_inspected") || 0;
        this.registry.set("objects_inspected", currentInspected + 1);
      }
    });

    const handleInteractionSubmitted = (data: {
      instanceId: string;
      placedItems: (string | null)[];
    }) => {
      this.events.emit(GameEvents.DIALOGUE_ENDED);
      const p = this.placeholderSystem.getPlaceholderByInstanceId(
        data.instanceId,
      );
      if (p) {
        this.mechanicsManager.handleInteraction(this, p, data);
      }
      this.checkDialogState();
    };

    this.onSceneEvent(
      GameEvents.INTERACTION_SUBMITTED,
      handleInteractionSubmitted,
    );

    // A repair terminal lists what was said on its floor.
    this.onSceneEvent(
      GameEvents.SHOW_DIALOGUE_REQUEST,
      (lines: DialogueLine[]) => this.logFloorDialogue(lines),
    );

    this.events.on("item-dropped", this.handleItemDropped, this);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.events.off("item-dropped", this.handleItemDropped, this);
      this.collectibleSystem?.destroy();
      this.hintKeySystem?.destroy();
      this.tutorialSystem?.destroy();
      for (const puzzle of this.floorPuzzles) puzzle.destroy();
      // Leaving mid-fight ends the attempt without beating the boss.
      this.endBossAttempt(false);
      // It takes the boss's life out of the HUD.
      this.bossSystem?.destroy();
      this.contextBlocks?.destroy();
      this.aiTokens?.destroy();
      for (const gate of this.tokenGates) gate.label.destroy();
      useGameUIStore.getState().closeBackpackTutorial();
      // The next level starts without a floor or a shortfall in the HUD.
      useGameUIStore.getState().setPlayerFloor(null);
      useGameUIStore.getState().setAiTokenShortfall(null);
      EventBus.emit("player:floor-changed", null);
      EventBus.emit("ai-tokens:shortfall", null);
      this.mariaGuide?.destroy();
      this.badgeSystem.destroy();
      AudioManager.destroy();
      this.unsubscribeFromEventBus();
    });
  }

  /**
   * Completes the level once every active mission is done: records the
   * result, submits the score and saves progression.
   */
  private completeLevelIfAllMissionsDone() {
    if (this.levelCompleted) return;
    const missionIds = this.levelDef.activeMissions || [];
    if (missionIds.length === 0) return;
    const allDone = missionIds.every(
      (id) => this.questManager.getStatus(id) === QuestStatus.COMPLETED,
    );
    if (!allDone) return;

    this.levelCompleted = true;
    const payload = this.scoreManager.getPayload();

    analytics.complete(
      { level_id: this.levelId, step: "level" },
      {
        error_count: payload.floors.reduce(
          (sum, floor) => sum + floor.errors + floor.repairErrors,
          0,
        ),
        // The time spent counts from the start of the level's score.
        duration_ms: Date.now() - new Date(payload.startedAt).getTime(),
        score: payload.totalQuarters,
        stars: payload.totalStars,
        rating: payload.rating,
      },
    );

    void this.persistenceBridge.submitScore();

    this.progressionManager.recordLevelCompleted(
      this.levelId,
      this.levelDef.levelNumber,
      payload.totalStars,
      payload.totalQuarters,
      new Date().toISOString(),
    );
    if (this.aiTokens) {
      this.progressionManager.recordAiTokens(
        this.levelId,
        { collected: this.aiTokens.credited, spent: this.aiTokens.spent },
        new Date().toISOString(),
      );
    }
    if (this.aiTokens?.allCollected) {
      this.progressionManager.recordAllAiTokensCollected(this.levelId);
    }
    void this.persistenceBridge.saveProgress();
    this.setLevelBadgeStats(payload.totalStars);

    this.levelManager.updateProgress();

    // The last repair's panel is still open here, and closing it starts
    // the ending. Otherwise the ending waits a tick, so the UI scene that
    // shows dialogues is up even when the level completes as it loads.
    if (!this.activeRepair) {
      this.time.delayedCall(0, () => this.startLevelEnding());
    }
  }

  /**
   * Sets the registry stats of a completed level. BadgeSystem watches the
   * registry, so this unlocks the level's badges.
   */
  private setLevelBadgeStats(totalStars: number) {
    this.registry.set(levelCompletedStat(this.levelId), 1);
    const maxStars = this.scoreManager.getMaxStars();
    if (maxStars > 0 && totalStars >= maxStars) {
      this.registry.set(levelPerfectStat(this.levelId), 1);
    }
    if (this.laserHits === 0 && this.bossHits === 0) {
      this.registry.set(levelUnhurtStat(this.levelId), 1);
    }
    this.registry.set(
      AI_TOKEN_LEVELS_STAT,
      aiTokenBadgeProgress(this.progressionManager.allAiTokensLevels()),
    );
  }

  // Subscribes to a global EventBus event for the lifetime of this scene instance.
  // The unsubscriber is tracked so SHUTDOWN removes only the listener this scene
  // registered. EventBus.off(event) without a handler would wipe every listener for
  // that event, including the ones React owns.
  private onEventBus<K extends keyof GameEventMap>(
    event: K,
    fn: (data: GameEventMap[K]) => void,
  ) {
    this.eventBusUnsubs.push(EventBus.on(event, fn));
  }

  private unsubscribeFromEventBus() {
    for (const unsubscribe of this.eventBusUnsubs) {
      unsubscribe();
    }
    this.eventBusUnsubs = [];
  }

  // Same idea for this scene's own emitter. Phaser reuses the scene instance
  // and this.events across restarts, so a listener added in create() without
  // a matching off() runs once more for every level played in the session.
  // off() takes the exact handler, so listeners other code added to
  // this.events stay in place.
  private onSceneEvent<A extends unknown[]>(
    event: string,
    fn: (...args: A) => void,
  ) {
    this.events.on(event, fn);
    this.sceneEventUnsubs.push(() => this.events.off(event, fn));
  }

  private unsubscribeFromSceneEvents() {
    for (const unsubscribe of this.sceneEventUnsubs) {
      unsubscribe();
    }
    this.sceneEventUnsubs = [];
  }

  /**
   * Builds the floor puzzles of the level. A floor whose terminal is not on
   * the map plays without its puzzle, so its terminal stays a regular open
   * repair.
   */
  private createFloorPuzzles(objectLayers: Phaser.Tilemaps.ObjectLayer[]) {
    // The switches of a boss fire its lasers, whatever floor they name.
    const bossSwitches = bossSwitchNames(this.floorContents);
    for (const content of this.floorContents) {
      const puzzle = new FloorPuzzleSystem(
        this,
        this.placeholderSystem,
        content,
        FLOOR_MISSIONS[this.levelId]?.[content.floor],
        this.floorPuzzleHooks(),
        bossSwitches,
      );
      if (puzzle.register(objectLayers)) {
        this.floorPuzzles.push(puzzle);
      }
    }

    // A floor object no puzzle picks up just isn't drawn, so name it.
    const terminals = this.floorContents.map((content) => content.terminal);
    const objects = objectLayers.flatMap((layer) => layer.objects);
    for (const obj of unclaimedFloorObjects(objects, terminals)) {
      console.warn(
        `[Game] ${obj.type} "${obj.name}" has no placeholder_id of a floor terminal, so no floor uses it`,
      );
    }
  }

  /**
   * Maria, the level's NPC, takes over the floor clues and hands each
   * floor's mission out. A map without her keeps the missions starting
   * with the level.
   */
  private createMariaGuide(objectLayers: Phaser.Tilemaps.ObjectLayer[]) {
    const [npc, ...others] = this.npcs;
    if (!npc || this.floorPuzzles.length === 0) return;
    if (others.length > 0) {
      console.warn("[Game] Only the first NPC of the map guides the floors");
    }
    this.mariaGuide = new MariaGuideSystem(
      this,
      npc,
      this.questManager,
      this.floorPuzzles,
      objectLayers,
    );
    this.mariaGuide.start();
  }

  private floorPuzzleOn(
    floor: number | undefined,
  ): FloorPuzzleSystem | undefined {
    return this.floorPuzzles.find((puzzle) => puzzle.floor === floor);
  }

  /**
   * A portal up stays shut, its light red, while the floor it leaves has its
   * terminal to repair. Portals find their floor in the Tiled `floor`
   * property. Every portal also stays shut while the player carries a
   * floor's chip, so the chip stays on its floor. A portal up into a
   * floor whose terminal costs AI tokens stays shut until the player
   * collected them. Those two leave the light alone. While a boss is
   * engaged, every portal of its floor stays shut, its light red, until the
   * boss is beaten.
   */
  private lockPortalsUntilRepair() {
    const carriesChip = () =>
      this.floorPuzzles.some((puzzle) =>
        puzzle.ownsChip(this.player.carriedItem),
      );
    const bossHolds = (from: Portal) => {
      const boss = this.bossSystem;
      return boss?.engaged === true && from.floor === boss.floor;
    };
    const isPowered = (from: Portal) =>
      !bossHolds(from) &&
      !portalLocked(from.floor, from.targetPortal?.floor, (floor) =>
        this.floorPuzzleOn(floor)?.isRepaired(),
      );
    for (const portal of this.portals) {
      portal.setLock({
        isPowered,
        isLocked: (from) =>
          carriesChip() || !isPowered(from) || this.tokensShort(from),
        onBlocked: (from) => {
          if (this.blockPortalWhileCarrying()) return;
          if (bossHolds(from)) return;
          if (!isPowered(from)) {
            const lines = this.floorPuzzleOn(from.floor)?.lockedPortalLines();
            if (!lines) return;
            this.events.emit(
              GameEvents.SHOW_DIALOGUE_REQUEST,
              lines,
              undefined,
              { x: from.x, y: from.y },
            );
            return;
          }
          if (this.tokensShort(from)) this.callSofiaForTokens(from);
        },
      });
    }
  }

  /**
   * Places the level's AI tokens and the signs of the elevators that ask for
   * them. A map without `Token` points has neither, and the HUD no counter.
   */
  private createAiTokens(mapData: MapData) {
    const spots = parseTokenSpots(
      Object.values(mapData.objectLayers),
      this.mapScale,
    );
    if (spots.length === 0) {
      useGameUIStore.getState().setAiTokens(null);
      EventBus.emit("ai-tokens:changed", null);
      return;
    }

    const lines = this.floorLines;
    this.tokenGates = this.portals.flatMap(
      (portal) => this.tokenGateFor(portal, spots, lines) ?? [],
    );
    this.aiTokens = new AiTokenSystem(this, spots, {
      onChange: (credited) => {
        for (const gate of this.tokenGates) gate.label.setCollected(credited);
        this.syncAiTokenShortfall(credited);
      },
      onCollect: (spot, balance) => {
        const floor = floorOf(spot.y, lines);
        analytics.tokenCollect({
          level_id: this.levelId,
          ...(floor !== undefined && { floor }),
          token_id: spot.name,
          balance,
        });
      },
    });
    this.mariaGuide?.setTokenWarning((floor) => this.tokenWarning(floor));
  }

  /**
   * The gate of a portal up into a floor whose terminal costs AI tokens, or
   * null. With fewer tokens on its floor and below than it asks, the portal
   * stays open and the map gap is named, so no player is ever stuck.
   */
  private tokenGateFor(
    portal: Portal,
    spots: readonly TokenSpot[],
    lines: readonly FloorLine[],
  ): TokenGate | null {
    const target = portal.targetPortal?.floor;
    const required = tokensAsked(
      portal.floor,
      target,
      this.floorPuzzleOn(target)?.tokenCost(),
    );
    if (required === 0 || portal.floor === undefined) return null;

    const where = `[Game] The portal from floor ${portal.floor} to floor ${target}`;
    const reachable = tokensUpTo(spots, lines, portal.floor);
    if (reachable < required) {
      console.error(
        `${where} asks for ${required} AI tokens, but only ${reachable} lie on floor ${portal.floor} or below`,
      );
      return null;
    }
    const sofiaLines = this.floorPuzzleOn(portal.floor)?.tokenPortalLines();
    if (!sofiaLines) {
      console.error(
        `${where} asks for AI tokens, so floor ${portal.floor} needs tokenPortalLines`,
      );
    }
    return {
      portal,
      required,
      lines: sofiaLines ?? [],
      label: new TokenGateLabel(this, portal.x, portal.elevatorTop, required),
    };
  }

  /**
   * Whether the portal asks for more AI tokens than Marli held in this
   * level, the carried ones included.
   */
  private tokensShort(portal: Portal): boolean {
    const gate = this.tokenGates.find((entry) => entry.portal === portal);
    if (!gate) return false;
    return (this.aiTokens?.credited ?? 0) < gate.required;
  }

  /**
   * Turns the map's lasers on and off. A hit puts back what Marli carries
   * or pushes and respawns her at the laser's `respawnPoint`, or at the
   * map's `SpawnPoint` without one. The backpack keeps its blocks.
   */
  private createLaserSystem(mapData: MapData) {
    if (this.lasers.length === 0) return;
    const layers = Object.values(mapData.objectLayers);
    this.laserSystem = new LaserSystem(
      this,
      this.lasers,
      this.player,
      this.mapScale,
      {
        respawnAt: (laser) =>
          respawnPosition(
            laser.respawnPointId,
            layers,
            this.mapScale,
            this.mapSpawn,
          ),
        returnHeldItems: () => {
          const { grabbed, carried } = this.player.releaseHeldItems();
          if (carried) {
            carried.setCarried(false);
            carried.returnHome();
          }
          if (grabbed) {
            // Dropped at home, so a floor's kiosk takes its terminal along.
            grabbed.returnHome();
            grabbed.setGrabbed(false);
          }
        },
        onHit: (laser, hitCount) => {
          this.laserHits = hitCount;
          const body = this.player.body as Phaser.Physics.Arcade.Body;
          const floor = floorOf(body.center.y, this.floorLines);
          analytics.laserHit({
            level_id: this.levelId,
            ...(floor !== undefined && { floor }),
            laser_id: laser.laserId,
            hit_count: hitCount,
          });
        },
      },
    );
  }

  /**
   * Draws the map's weight buttons and the doors they open. A button opens
   * its door when Marli stands on it with its `requiredWeight` of context
   * blocks.
   */
  private createWeightButtons(mapData: MapData) {
    const system = new WeightButtonSystem(
      this,
      Object.values(mapData.objectLayers),
      this.player,
      this.mapScale,
    );
    if (!system.isEmpty) this.weightButtons = system;
  }

  /**
   * The boss of the floor whose JSON has a `boss` block. It follows the
   * map's `BossPathPattern` layers, and its switches fire the lasers its
   * JSON names. Beating it turns the floor's terminal on. Without a name it
   * needs, the floor has no boss and its terminal stays off, so the error
   * names what is missing.
   */
  private createBossFight(mapData: MapData) {
    const content = this.floorContents.find((entry) => entry.boss);
    const boss = content?.boss;
    if (!content || !boss) return;
    const where = `[Game] Boss of floor ${content.floor}:`;
    const layers = Object.values(mapData.objectLayers);
    const puzzle = this.floorPuzzleOn(content.floor);
    const missionId = puzzle?.missionId;
    const laserSystem = this.laserSystem;
    if (!puzzle || !missionId || !laserSystem) {
      console.error(`${where} needs the floor's puzzle, mission and lasers`);
      return;
    }

    const patterns = readBossPatterns(layers, this.mapScale);
    const point = namedObject(layers, boss.respawnPoint, "RespawnPoint");
    const fight: ProgressionWhere = {
      level_id: this.levelId,
      step: "boss",
      floor: content.floor,
    };
    const switches = boss.switches.flatMap((entry) => {
      const obj = namedObject(layers, entry.switch, "Switch");
      const laser = this.lasers.find((item) => item.laserId === entry.laser);
      if (!obj || !laser) {
        console.error(
          `${where} needs Switch "${entry.switch}" and Laser "${entry.laser}"`,
        );
        return [];
      }
      const rawScale = TiledUtils.getProperty(obj, "scale");
      const { x, y } = TiledUtils.scaleCoords(obj, this.mapScale);
      return [
        {
          name: entry.switch,
          x,
          y,
          scale: rawScale !== undefined ? Number(rawScale) : this.mapScale,
          laser,
        },
      ];
    });
    if (!point) {
      console.error(`${where} no RespawnPoint "${boss.respawnPoint}"`);
    }
    if (patterns.length === 0) {
      console.error(`${where} no BossPathPattern layer with a path`);
    }
    if (!point || patterns.length === 0) return;
    if (switches.length < boss.switches.length) return;

    const guide = this.mariaGuide;
    this.bossSystem = new BossSystem(
      this,
      this.player,
      {
        missionId,
        floor: content.floor,
        patterns,
        switches,
        respawn: respawnPosition(
          point.id,
          layers,
          this.mapScale,
          this.mapSpawn,
        ),
      },
      {
        dismissGuide: (done) => {
          if (guide) guide.vanish(done);
          else done();
        },
        sendPlayerBack: (spot) => {
          if (laserSystem.sendBack(spot)) this.bossHits += 1;
        },
        // One-way platforms let the drills and the orb through.
        isSolid: (x, y) => hasTile(mapData.colliders, x, y),
        // The sparks of the drills and the orb land on one-way platforms.
        isPlatform: (x, y) => hasTile(mapData.oneWayColliders, x, y),
        isFloorSolved: () => puzzle.isSolved(),
        onFightBegun: () => {
          this.bossAttempt = {
            where: fight,
            attempt: countInSession(`boss:${this.levelId}`),
            startedAt: Date.now(),
          };
          analytics.start(fight);
          // The boss track starts at once, in place of the level's music.
          const bossMusic = getLevelAudioManifest(this.levelId)?.bossMusic;
          if (bossMusic) AudioManager.playMusic(bossMusic.key);
        },
        onDefeated: () => {
          this.endBossAttempt(true);
          if (this.bossHits === 0) {
            this.registry.set(bossUnhurtStat(this.levelId), 1);
          }
          puzzle.powerOnAfterBoss();
          // The level's music restarts from the beginning.
          this.playLevelMusic();
        },
      },
      this.mapScale,
    );
  }

  /**
   * Sends the attempt at the boss fight under way, once. The attempt starts
   * when the boss shows up and ends when it is beaten, when time runs out or
   * when the scene closes mid-fight. A win also completes the fight.
   */
  private endBossAttempt(beaten: boolean) {
    const fight = this.bossAttempt;
    if (!fight) return;
    this.bossAttempt = null;
    analytics.attempt(fight.where, {
      attempt: fight.attempt,
      is_correct: beaten,
    });
    if (!beaten) return;
    analytics.complete(fight.where, {
      attempt_count: fight.attempt,
      duration_ms: Date.now() - fight.startedAt,
    });
  }

  /**
   * Tells the HUD the floor Marli is on, when it changes. `y` is the middle
   * of her body, always between her floor's line and the one above.
   */
  private syncPlayerFloor(y: number) {
    const floor = floorOf(y, this.floorLines);
    if (floor === undefined || floor === this.playerFloor) return;
    this.playerFloor = floor;
    const data = { floor, total: this.floorLines.length };
    useGameUIStore.getState().setPlayerFloor(data);
    useGameUIStore.getState().setBackpackUsable(this.backpackOpensOn(floor));
    EventBus.emit("player:floor-changed", data);
    this.syncAiTokenShortfall(this.aiTokens?.credited ?? 0);
  }

  /**
   * Tells the HUD how many tokens the elevator up from Marli's floor still
   * asks, when that changes. Null on a floor whose elevator asks no more.
   */
  private syncAiTokenShortfall(credited: number) {
    const shortfall = tokenShortfall(
      this.tokenGates.map(({ portal, required }) => ({
        fromFloor: portal.floor,
        toFloor: portal.targetPortal?.floor,
        required,
      })),
      this.playerFloor,
      credited,
    );
    const shown = this.aiTokenShortfall;
    if (
      shortfall?.missing === shown?.missing &&
      shortfall?.toFloor === shown?.toFloor
    ) {
      return;
    }
    this.aiTokenShortfall = shortfall;
    useGameUIStore.getState().setAiTokenShortfall(shortfall);
    EventBus.emit("ai-tokens:shortfall", shortfall);
  }

  /** What Sof-IA says on a floor while its portal up asks for tokens. */
  private tokenWarning(floor: number): DialogueLine[] | undefined {
    const gate = this.tokenGates.find((entry) => entry.portal.floor === floor);
    if (!gate || gate.lines.length === 0 || !this.tokensShort(gate.portal)) {
      return undefined;
    }
    return gate.lines;
  }

  /**
   * Sof-IA comes beside the portal that refused Marli for lack of tokens and
   * says why. On a map without her, the portal says it.
   */
  private callSofiaForTokens(portal: Portal) {
    const gate = this.tokenGates.find((entry) => entry.portal === portal);
    if (!gate || gate.lines.length === 0) return;
    const say = (at: { x: number; y: number }) => {
      // She takes a moment to come: Marli may be riding, or have enough now.
      if (this.player.isRiding || !this.tokensShort(portal)) return;
      this.events.emit(
        GameEvents.SHOW_DIALOGUE_REQUEST,
        gate.lines,
        undefined,
        at,
      );
    };
    if (!this.mariaGuide?.comeToPortal(portal, say)) {
      say({ x: portal.x, y: portal.y });
    }
  }

  /**
   * Places the level's context blocks on the map's `ContextBlock` objects.
   * Invalid content leaves the level without them, and the HUD without the
   * backpack. A block no object places is not drawn.
   */
  private createContextBlocks(mapData: MapData) {
    useGameUIStore.getState().setBackpack(null);
    useGameUIStore.getState().setBackpackUsable(false);
    if (!this.levelDef.data.contextBlocks) return;

    const result = parseContextBlocks(
      this.cache.json.get(`${this.levelId}__context_blocks`),
    );
    if (!result.ok) {
      console.error("[Game] Invalid context blocks:", result.errors);
      return;
    }
    const { placed, unplaced, strays } = placeContextBlocks(
      result.content.blocks,
      parseContextBlockSpots(
        Object.values(mapData.objectLayers),
        this.mapScale,
      ),
    );
    // A block without a spot just isn't drawn, so name it.
    for (const id of unplaced) {
      console.warn(
        `[Game] Context block "${id}" has no ContextBlock object on the map, so it is not placed`,
      );
    }
    for (const name of strays) {
      console.warn(
        `[Game] ContextBlock "${name}" places no block: its block property is missing, names no block of the content, or names one already placed`,
      );
    }
    this.contextBlocks = new ContextBlockSystem(
      this,
      placed,
      this.mapScale,
      {
        walls: mapData.colliders,
        floors: [...mapData.colliders, ...mapData.oneWayColliders],
      },
      (weight) => this.player.setCarriedWeight(weight),
    );
    this.player.setContextBlocks(this.contextBlocks);
  }

  /**
   * TAB, or a click on the backpack on the HUD, opens the backpack with
   * Marli on the ground of a floor with blocks and free to move. It
   * freezes her and the world like a terminal, and React shows it. The
   * store write is what the panel reads; the EventBus event mirrors it.
   * The open panel takes TAB, ENTER and SPACE, and Phaser skips a key whose
   * default was prevented, so the game never sees them.
   */
  private openBackpack = () => {
    if (this.isBackpackOpen || !this.backpackReachable()) return;

    this.isBackpackOpen = true;
    this.player.isInDialogue = true;
    this.player.setVelocity(0, 0);
    this.physics.pause();
    useGameUIStore.getState().openBackpack();
    EventBus.emit("backpack:open", undefined);
  };

  /**
   * Marli stands on the ground of a floor with blocks and is free to move,
   * so the backpack, or its tutorial, may open.
   */
  private backpackReachable(): boolean {
    if (!this.contextBlocks) return false;
    if (this.playerFloor === null || !this.backpackOpensOn(this.playerFloor)) {
      return false;
    }
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    return (
      body.blocked.down &&
      !this.player.isInDialogue &&
      !this.player.isHeld &&
      !this.player.isApproaching &&
      !this.player.isRiding &&
      !this.player.isClimbingStairs
    );
  }

  private setupBackpackEvents() {
    onKeyDown(this, Actions.OPEN_BACKPACK, this.openBackpack);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      offKeyDown(this, Actions.OPEN_BACKPACK, this.openBackpack);
    });

    this.onEventBus("backpack:open-requested", this.openBackpack);

    this.onEventBus("backpack:drop", ({ blockId }) => {
      if (!this.isBackpackOpen) return;
      const body = this.player.body as Phaser.Physics.Arcade.Body;
      this.contextBlocks?.drop(
        blockId,
        this.player.x,
        body.bottom,
        this.player.flipX ? -1 : 1,
      );
    });

    this.onEventBus("backpack:close", () => {
      if (!this.isBackpackOpen) return;
      this.isBackpackOpen = false;
      this.physics.resume();
      this.checkDialogState();
    });

    this.onSceneEvent(GameEvents.MISSION_ACCEPTED, this.openBackpackTutorial);
    this.onEventBus("backpack-tutorial:open-requested", () => {
      if (this.isBackpackTutorialOpen || !this.backpackReachable()) return;
      this.showBackpackTutorial();
    });
    this.onEventBus("backpack-tutorial:close", () => {
      if (!this.isBackpackTutorialOpen) return;
      this.isBackpackTutorialOpen = false;
      this.physics.resume();
      this.checkDialogState();
    });
  }

  /**
   * The backpack tutorial opens once per run of a level with context
   * blocks, when Sof-IA's first lines hand the first mission out. A retry
   * after the time runs out restarts the scene, so it shows again. The
   * HUD's tutorial button shows it again on a floor where the backpack
   * opens.
   */
  private openBackpackTutorial = () => {
    if (!this.contextBlocks || this.backpackTutorialShown) return;
    this.showBackpackTutorial();
  };

  /** It freezes Marli, the world and the clock until the player closes it. */
  private showBackpackTutorial() {
    this.backpackTutorialShown = true;
    this.isBackpackTutorialOpen = true;
    this.player.isInDialogue = true;
    this.player.setVelocity(0, 0);
    this.physics.pause();
    useGameUIStore.getState().openBackpackTutorial();
    EventBus.emit("backpack-tutorial:open", undefined);
  }

  /** Active missions already handed out, in the level's order. */
  private startedMissions(): string[] {
    return (this.levelDef.activeMissions || []).filter(
      (id) => this.questManager.getStatus(id) !== QuestStatus.IDLE,
    );
  }

  private floorPuzzleHooks(): FloorPuzzleHooks {
    return {
      missionStarted: (missionId) =>
        this.questManager.getStatus(missionId) !== QuestStatus.IDLE,
      recordFloorError: (floorIndex) =>
        this.scoreManager.recordFloorError(floorIndex),
      completeFloor: (floorIndex) =>
        this.scoreManager.completeFloor(floorIndex),
      completeRepair: (floorIndex, wrongValidations) => {
        this.scoreManager.completeRepair(floorIndex, wrongValidations);
        this.contextBlocks?.discard(this.floorBlockIds(floorIndex + 1));
      },
      shake: () => this.effects.shake(),
      spendAiTokens: (amount, at, floor) => {
        const tokens = this.aiTokens;
        if (!tokens) return;
        const spent = tokens.spend(amount, at);
        analytics.tokenSpend({
          level_id: this.levelId,
          floor,
          cost: amount,
          spent,
          balance: tokens.balance,
        });
      },
      levelId: this.levelId,
    };
  }

  /**
   * The context blocks of a floor, as its block terminal's JSON lists them.
   * A floor whose terminal reads no blocks has none.
   */
  private floorBlockIds(floor: number): string[] {
    const terminal = this.floorContents.find(
      (content) => content.floor === floor,
    )?.terminal;
    const placeholder =
      terminal && this.placeholderSystem.getPlaceholderByInstanceId(terminal);
    if (!placeholder) return [];
    const kind = BLOCK_REPAIR_KINDS.find(
      (k) => k === getRepairKind(placeholder.id),
    );
    return (kind && this.repairContent?.[kind]?.blocks) ?? [];
  }

  /**
   * The backpack opens only on a floor with blocks, so not on the boss's.
   * A block's spot does not tell its floor: some sit on platforms above the
   * next floor's line.
   */
  private backpackOpensOn(floor: number): boolean {
    return this.floorBlockIds(floor).length > 0;
  }

  /** A floor's chip stays on its floor: its puzzle refuses the portal. */
  private blockPortalWhileCarrying(): boolean {
    const carried = this.player.carriedItem;
    return this.floorPuzzles.some((puzzle) => puzzle.blockPortal(carried));
  }

  private findFloorPuzzleInteraction(): (() => void) | null {
    if (this.activeRepair) return null;
    const body = this.player.body as Phaser.Physics.Arcade.Body | null;
    const footY = body ? body.bottom : this.player.y;
    const bossSwitch = this.bossSystem?.findInteraction(this.player.x, footY);
    if (bossSwitch) return bossSwitch;
    for (const puzzle of this.floorPuzzles) {
      const interaction = puzzle.findInteraction(this.player.x, footY);
      if (interaction) return interaction;
    }
    return null;
  }

  private repairHintTarget(
    p: PlaceholderInstance,
    kind: RepairKind,
  ): HintTarget {
    const placeholders = this.placeholderSystem;
    const isAvailable = () =>
      this.hasRepairContent(kind) && !p.isFilled && !p.isLocked;
    return {
      get x() {
        return placeholders.getInteractionPoint(p).x;
      },
      get y() {
        return placeholders.getInteractionPoint(p).y;
      },
      get interactionY() {
        return placeholders.getInteractionPoint(p).y;
      },
      get displayHeight() {
        return placeholders.getInteractionPoint(p).height;
      },
      get hintY() {
        const sprite = p.hintSprite;
        return sprite instanceof Phaser.GameObjects.Sprite
          ? sprite.y - sprite.displayHeight * sprite.originY
          : placeholders.getInteractionPoint(p).top;
      },
      get active() {
        return isAvailable();
      },
      interactionDistance: getInteractionConfig(p.type).range,
    };
  }

  private findNearbyRepair(): {
    placeholder: PlaceholderInstance;
    kind: RepairKind;
  } | null {
    if (!this.repairContent || this.activeRepair) return null;

    const body = this.player.body as Phaser.Physics.Arcade.Body | null;
    const footY = body ? body.bottom : this.player.y;
    let nearest: { placeholder: PlaceholderInstance; kind: RepairKind } | null =
      null;
    let nearestDist = Number.POSITIVE_INFINITY;

    for (const placeholder of this.placeholderSystem.getAll()) {
      if (placeholder.isFilled || placeholder.isLocked) continue;
      const kind = getRepairKind(placeholder.id);
      if (!kind || !this.hasRepairContent(kind)) continue;

      const point = this.placeholderSystem.getInteractionPoint(placeholder);
      const dist = Phaser.Math.Distance.Between(
        this.player.x,
        footY,
        point.x,
        point.y,
      );
      const { range } = getInteractionConfig(placeholder.type);
      if (dist < range && dist < nearestDist) {
        nearest = { placeholder, kind };
        nearestDist = dist;
      }
    }
    return nearest;
  }

  /**
   * Keeps the lines said on Maria's floor. Talks follow her, so her floor
   * is the one the player works on. Without her, nothing is kept.
   */
  private logFloorDialogue(lines: readonly DialogueLine[]) {
    const floor = this.mariaGuide?.currentFloor();
    if (floor === undefined) return;
    this.floorDialogues.set(floor, [
      ...(this.floorDialogues.get(floor) ?? []),
      ...lines,
    ]);
  }

  /** The lines said so far on the floor of a repair terminal. */
  private floorHistory(instanceId: string): DialogueLine[] {
    const floor = this.floorContents.find(
      (content) => content.terminal === instanceId,
    )?.floor;
    return floor === undefined ? [] : (this.floorDialogues.get(floor) ?? []);
  }

  /**
   * Whether the level brings the text of this kind of terminal. The Fase 2
   * block terminals are optional, so a level without them never opens one.
   */
  private hasRepairContent(kind: RepairKind): boolean {
    return this.repairContent?.[kind] !== undefined;
  }

  /**
   * The context blocks a terminal reads when it opens: the first ones Marli
   * carries, up to the slots of a block terminal. The level 1 terminals
   * ignore them, and a level without blocks gives none.
   */
  private insertedBlocks(): BackpackBlock[] {
    return (
      this.contextBlocks?.state().blocks.slice(0, REPAIR_BLOCK_SLOTS) ?? []
    );
  }

  /**
   * Whether Marli carries more blocks than a block terminal reads. Such a
   * terminal stays shut, so it never drops a block without a word.
   */
  private carriesTooManyBlocks(kind: RepairKind): boolean {
    if (!BLOCK_REPAIR_KINDS.some((k) => k === kind)) return false;
    const carried = this.contextBlocks?.state().blocks.length ?? 0;
    return carried > REPAIR_BLOCK_SLOTS;
  }

  /** Asks Marli to drop a block, once while the ask is still on screen. */
  private raiseTooManyBlocks() {
    const shown = useGameUIStore
      .getState()
      .toasts.some((t) => t.message === TOO_MANY_BLOCKS_MESSAGE && !t.exiting);
    if (shown) return;
    EventBus.emit("ui:toast-show", {
      message: TOO_MANY_BLOCKS_MESSAGE,
      duration: TOO_MANY_BLOCKS_TOAST_MS,
    });
  }

  /**
   * Freezes the player and the world, then hands the terminal to React.
   * The store write is what the panel reads; the EventBus event mirrors it.
   */
  private openRepair(instanceId: string, kind: RepairKind) {
    if (!this.repairContent || !this.hasRepairContent(kind)) return;
    if (this.carriesTooManyBlocks(kind)) {
      this.raiseTooManyBlocks();
      return;
    }

    this.activeRepair = { instanceId, kind };
    this.player.isInDialogue = true;
    this.player.setVelocity(0, 0);
    this.physics.pause();

    useGameUIStore.getState().openRepair({
      instanceId,
      kind,
      content: this.repairContent,
      history: this.floorHistory(instanceId),
      blocks: this.insertedBlocks(),
    });
    EventBus.emit("repair:open", { instanceId, kind });

    // Reopening the terminal does not start the repair again.
    if (!this.repairStartedAt.has(instanceId)) {
      this.repairStartedAt.set(instanceId, Date.now());
      const where = this.repairWhere(kind, instanceId);
      if (where) analytics.start(where);
    }
  }

  /**
   * Where a repair is, for the analytics events. The floor comes from the
   * floor puzzle that owns the terminal. A terminal outside a floor puzzle
   * has no floor, so it sends no events.
   */
  private repairWhere(
    kind: RepairKind,
    instanceId: string,
  ): ProgressionWhere | null {
    const puzzle = this.floorPuzzles.find((p) => p.ownsTerminal(instanceId));
    if (!puzzle) return null;
    return { level_id: this.levelId, step: kind, floor: puzzle.floor };
  }

  private findNearbyTransition(): LevelTransitionSpot | null {
    if (this.pendingLevelId) return null;
    const body = this.player.body as Phaser.Physics.Arcade.Body | null;
    const footY = body ? body.bottom : this.player.y;
    return findNearbyLevelTransition(
      this.levelTransitions,
      this.player.x,
      footY,
    );
  }

  private findNearbyBoard(): BadgeBoardSpot | null {
    if (this.pendingLevelId) return null;
    const body = this.player.body as Phaser.Physics.Arcade.Body | null;
    const footY = body ? body.bottom : this.player.y;
    return findNearbyBadgeBoard(this.badgeBoards, this.player.x, footY);
  }

  /**
   * Opens the badge panel. It lives in the React store, and the scene holds
   * the player while it is open, see `setupBadgeGalleryEvents`.
   */
  private openBadgeBoard() {
    useGameUIStore.getState().setBadgeGalleryOpen(true);
  }

  /** Rodrigo's briefing: the call in the chat of a computer's first level. */
  private briefingLines(): DialogueLine[] | undefined {
    for (const spot of this.levelTransitions) {
      const lines = this.aiChats.get(spot.targetLevelId)?.chat.briefing;
      if (lines) return lines;
    }
    return undefined;
  }

  /**
   * The conversation for a level, with the call that sent Marli there in
   * its history: its own briefing, or the debriefing of the level before.
   */
  private terminalChat(
    spot: LevelTransitionSpot,
    targetLevelId: string,
  ): AiChatBundle | null {
    const bundle = this.aiChats.get(targetLevelId);
    if (!bundle) return null;
    if (bundle.chat.briefing) return bundle;
    const chain = levelChain(spot.targetLevelId, nextLevelOf);
    const previous = chain[chain.indexOf(targetLevelId) - 1];
    const history = previous
      ? this.aiChats.get(previous)?.chat.debriefing
      : undefined;
    return history ? { ...bundle, history } : bundle;
  }

  /**
   * Opens what the computer offers. While a level of its chain is not done,
   * the computer hands the AI terminal the first one that is not. Once every
   * level is done, or the game is finished, it opens the level choice instead.
   */
  private openLevelTransition(spot: LevelTransitionSpot) {
    const chain = levelChain(spot.targetLevelId, nextLevelOf);
    const isCompleted = (levelId: string) => this.isLevelCompleted(levelId);
    if (
      this.progressionManager.isGameFinished() ||
      choiceUnlocked(chain, isCompleted)
    ) {
      this.openLevelChoice(spot, chain);
      return;
    }
    this.openTerminal(
      spot,
      resolveLevelTarget(spot.targetLevelId, nextLevelOf, isCompleted),
    );
  }

  /**
   * The level choice, once every level of the computer's chain is done or the
   * game is finished. The rows follow the story, and the cursor starts on the
   * last one, the level the computer opened before. A pick opens that level's
   * terminal, see `setupLevelChoiceEvents`.
   */
  private openLevelChoice(spot: LevelTransitionSpot, chain: string[]) {
    const options = chain.map((levelId) => ({
      levelId,
      label: LEVEL_REGISTRY[levelId]?.title ?? levelId,
    }));
    this.choiceSpot = spot;
    this.isLevelChoiceOpen = true;
    this.player.isInDialogue = true;
    this.player.setVelocity(0, 0);
    this.physics.pause();

    useGameUIStore.getState().setLevelChoiceOpen(true);
    this.events.emit(GameEvents.SHOW_LEVEL_CHOICE_REQUEST, {
      options,
      index: initialChoiceIndex(options.length),
    });
  }

  /** Freezes the player and the world, then hands the AI terminal to React. */
  private openTerminal(spot: LevelTransitionSpot, targetLevelId: string) {
    this.pendingLevelId = targetLevelId;
    this.isLevelTransitionOpen = true;
    this.player.isInDialogue = true;
    this.player.setVelocity(0, 0);
    this.physics.pause();

    useGameUIStore.getState().openLevelTransition({
      targetLevelId,
      chat: this.terminalChat(spot, targetLevelId),
    });
    EventBus.emit("level-transition:open", { targetLevelId });
  }

  private setupLevelTransitionEvents() {
    this.onEventBus("level-transition:close", ({ targetLevelId }) => {
      if (this.pendingLevelId !== targetLevelId) return;
      this.pendingLevelId = null;
      this.isLevelTransitionOpen = false;
      this.physics.resume();
      this.checkDialogState();
    });

    // The world stays paused while the circle closes. pendingLevelId stays
    // set, so the computer cannot be used again while the next level loads.
    this.onEventBus("level-transition:confirm", ({ targetLevelId }) => {
      if (this.pendingLevelId !== targetLevelId) return;
      this.isLevelTransitionOpen = false;
      this.travelTo(targetLevelId);
    });
  }

  /**
   * The UI scene reports a pick or a cancel of the level choice. A pick opens
   * that level's terminal, which holds the player like any other. A cancel
   * frees the player, as closing a terminal does.
   */
  private setupLevelChoiceEvents() {
    this.onSceneEvent(GameEvents.LEVEL_CHOICE_PICKED, (levelId: string) => {
      const spot = this.choiceSpot;
      if (!spot) return;
      this.closeLevelChoice();
      useGameUIStore.getState().setLevelChoiceOpen(false);
      this.openTerminal(spot, levelId);
    });
    this.onSceneEvent(GameEvents.LEVEL_CHOICE_CANCELLED, () => {
      this.closeLevelChoice();
      // The ESC that closed the choice also reaches the React overlay, after
      // this scene. The store keeps the choice open until the next frame, so
      // that ESC cannot open the pause over the choice it just closed.
      this.time.delayedCall(0, () =>
        useGameUIStore.getState().setLevelChoiceOpen(false),
      );
      this.physics.resume();
      this.checkDialogState();
    });
  }

  /** Clears the scene's side of the level choice. The caller clears the store. */
  private closeLevelChoice() {
    this.isLevelChoiceOpen = false;
    this.choiceSpot = null;
  }

  /**
   * Closes the circle over the paused world, then loads the level.
   * `returnFrom` is the level whose result sends Marli back.
   */
  private travelTo(levelId: string, returnFrom?: string) {
    AudioManager.fadeOutMusic(LEVEL_TRANSITION_IRIS_MS);
    new IrisTransition(this, this.player).close(LEVEL_TRANSITION_IRIS_MS, () =>
      this.scene.restart({ levelId, irisOpen: true, returnFrom }),
    );
  }

  /**
   * The level's victory video plays first, with the player held. Then
   * Maria says goodbye, and the result shows once she is done. A level
   * without her shows the result right away.
   */
  private startLevelEnding() {
    if (this.levelEnding !== "none") return;
    const video = this.levelDef.victoryVideo;
    if (!video) {
      this.sayFarewell();
      return;
    }
    this.levelEnding = "video";
    this.player.isInDialogue = true;
    this.player.setVelocity(0, 0);
    this.playVideo(video, () => {
      this.playLevelMusic();
      this.sayFarewell();
    });
  }

  private sayFarewell() {
    if (this.mariaGuide?.farewell()) {
      this.levelEnding = "farewell";
      return;
    }
    this.openLevelResult();
  }

  /**
   * Freezes the player and the world for good, then hands the result to
   * React. The panel has no way to close: its button leads to the office.
   */
  private openLevelResult() {
    this.levelEnding = "result";
    this.player.isInDialogue = true;
    this.player.setVelocity(0, 0);
    this.physics.pause();

    const result = this.scoreManager.getResult();
    useGameUIStore.getState().openLevelResult(result);
    EventBus.emit("level-result:open", result);
  }

  /**
   * The gallery lives only in the React store, so the scene follows the
   * store to hold the player like the other panels do.
   */
  private setupBadgeGalleryEvents() {
    this.eventBusUnsubs.push(
      useGameUIStore.subscribe((state, prev) => {
        if (state.badgeGalleryOpen === prev.badgeGalleryOpen) return;
        this.isBadgeGalleryOpen = state.badgeGalleryOpen;
        if (!this.player) return;
        if (this.isBadgeGalleryOpen) {
          this.player.isInDialogue = true;
          this.player.setVelocity(0, 0);
        } else {
          this.checkDialogState();
        }
      }),
    );
  }

  /**
   * The pause menu lives only in the React store, so the scene follows it.
   * While it is open, this scene and the UI scene sleep, so the clock, the
   * physics, the tweens and the timers wait. Leaving it for the office drops
   * the level's progress, as a restart does.
   */
  private setupPauseEvents() {
    this.eventBusUnsubs.push(
      useGameUIStore.subscribe((state, prev) => {
        if (state.pauseOpen === prev.pauseOpen) return;
        if (state.pauseOpen) {
          this.scene.pause(SceneNames.UI);
          this.scene.pause();
          return;
        }
        this.scene.resume(SceneNames.UI);
        this.scene.resume();
        // A key let go while the scene slept never reached it.
        this.input.keyboard?.resetKeys();
      }),
    );

    this.onEventBus("pause:leave-level", () => {
      if (this.levelId === START_LEVEL_ID || this.levelEnding !== "none") {
        return;
      }
      this.levelEnding = "leaving";
      this.player.isInDialogue = true;
      this.player.setVelocity(0, 0);
      this.physics.pause();
      // No `returnFrom`: Rodrigo only calls about a finished level.
      this.travelTo(START_LEVEL_ID);
    });
  }

  /**
   * The result's button leads to the office, with the world still paused,
   * for every level. After the last level, the office shows the credits once
   * Rodrigo's call ends.
   */
  private setupLevelResultEvents() {
    this.onEventBus("level-result:confirm", () => {
      if (this.levelEnding !== "result") return;
      this.levelEnding = "leaving";
      this.travelTo(START_LEVEL_ID, this.levelId);
    });

    // Marli is already in the office, so closing the credits frees her there.
    this.onEventBus("credits:close", () => {
      if (this.levelEnding !== "credits") return;
      this.levelEnding = "none";
      this.physics.resume();
      this.checkDialogState();
    });
  }

  /**
   * Rolls the credits over the office, with Marli held as she is for the
   * result panel.
   */
  private openEndingCredits() {
    this.levelEnding = "credits";
    this.player.isInDialogue = true;
    this.player.setVelocity(0, 0);
    this.physics.pause();
    useGameUIStore.getState().openCredits();
  }

  private setupRepairEvents() {
    this.onEventBus("repair:close", ({ instanceId }) => {
      if (this.activeRepair?.instanceId !== instanceId) return;
      this.activeRepair = null;
      this.physics.resume();
      this.checkDialogState();
      if (this.levelCompleted) this.startLevelEnding();
    });

    // The error sound comes with the feedback, which a board shows after its
    // check animation, so it is not part of the attempt.
    this.onEventBus("repair:fail", () => {
      AudioManager.playSfx("sfx.puzzle.failure");
    });

    this.onEventBus(
      "repair:attempt",
      ({ instanceId, kind, correct, wrongCount, choices, choice }) => {
        const attempt = (this.repairAttempts.get(instanceId) ?? 0) + 1;
        this.repairAttempts.set(instanceId, attempt);
        if (!correct) {
          this.repairWrongValidations.set(
            instanceId,
            (this.repairWrongValidations.get(instanceId) ?? 0) + 1,
          );
        }
        const where = this.repairWhere(kind, instanceId);
        if (!where) return;
        analytics.attempt(where, {
          attempt,
          is_correct: correct,
          wrong_item_count: wrongCount,
          choice_ids: choices,
        });
        // The decision is the whole answer of the supervision, so it goes
        // out with the errors so far.
        if (where.step === "supervision" && choice) {
          analytics.supervisionSubmit({
            level_id: this.levelId,
            floor: where.floor,
            decision: choice,
            is_correct: correct,
            error_count: this.repairWrongValidations.get(instanceId) ?? 0,
          });
        }
      },
    );

    // The panel closes right after this, which arrives as repair:close.
    this.onEventBus("repair:complete", ({ instanceId, kind }) => {
      const placeholder =
        this.placeholderSystem.getPlaceholderByInstanceId(instanceId);
      if (!placeholder || placeholder.isFilled) return;
      const floorPuzzle = this.floorPuzzles.find((puzzle) =>
        puzzle.ownsTerminal(instanceId),
      );
      if (floorPuzzle) {
        floorPuzzle.completeRepair(
          this.repairWrongValidations.get(instanceId) ?? 0,
        );
      } else {
        this.placeholderSystem.lockPlaceholder(instanceId);
      }
      const where = this.repairWhere(kind, instanceId);
      if (!where) return;
      const startedAt = this.repairStartedAt.get(instanceId);
      analytics.complete(where, {
        attempt_count: this.repairAttempts.get(instanceId) ?? 0,
        error_count: this.repairWrongValidations.get(instanceId) ?? 0,
        ...(startedAt !== undefined && { duration_ms: Date.now() - startedAt }),
      });
    });
  }

  /**
   * The clock of a timed level. It starts when the player gets control:
   * once the circle opens, or once the loading screen goes away when the
   * level opens without it. A lost window focus holds it.
   */
  private setupMissionClock() {
    this.publishMissionClock();
    if (!this.missionClock) return;

    if (!this.irisOpenOnCreate) {
      this.onEventBus("loading:hidden", () => this.startMissionClock());
    }

    const onBlur = () => {
      this.isWindowBlurred = true;
    };
    const onFocus = () => {
      this.isWindowBlurred = false;
    };
    this.game.events.on(Phaser.Core.Events.BLUR, onBlur);
    this.game.events.on(Phaser.Core.Events.FOCUS, onFocus);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.game.events.off(Phaser.Core.Events.BLUR, onBlur);
      this.game.events.off(Phaser.Core.Events.FOCUS, onFocus);
    });

    this.onEventBus("game-over:retry", () => {
      if (this.gameOver !== "shown") return;
      this.gameOver = "retrying";
      this.travelTo(this.levelId);
    });
  }

  private startMissionClock() {
    this.clockStarted = true;
  }

  /**
   * Runs during exploration, dialogues and repairs. It holds before the
   * player gets control, while the window has no focus, during a
   * tutorial that blocks movement and during the backpack tutorial. It
   * stops for good once the level is
   * complete or the time is out. The test hook passes
   * `ignoreWindowFocus`, because the DevTools console takes the focus.
   */
  private missionClockRunning(ignoreWindowFocus = false): boolean {
    return (
      this.clockStarted &&
      (ignoreWindowFocus || !this.isWindowBlurred) &&
      !this.isTutorialBlocking &&
      !this.isBackpackTutorialOpen &&
      !this.levelCompleted &&
      this.gameOver === "none"
    );
  }

  private advanceMissionClock(delta: number, ignoreWindowFocus = false) {
    if (!this.missionClock || !this.missionClockRunning(ignoreWindowFocus)) {
      return;
    }
    for (const event of this.missionClock.advance(delta)) {
      if (event.type === "alert") {
        this.raiseClockAlert(event.remainingMs);
      } else {
        this.openGameOver();
      }
    }
    this.publishMissionClock();
  }

  /** Writes the clock to the HUD when the second or the style changes. */
  private publishMissionClock() {
    const clock = this.missionClock;
    const shown = clock
      ? { seconds: clockSeconds(clock.remainingMs), critical: clock.critical }
      : null;
    if (
      this.shownClock !== null &&
      shown !== null &&
      shown.seconds === this.shownClock.seconds &&
      shown.critical === this.shownClock.critical
    ) {
      return;
    }
    this.shownClock = shown;
    const data = clock
      ? { remainingMs: clock.remainingMs, critical: clock.critical }
      : null;
    useGameUIStore.getState().setMissionClock(data);
    EventBus.emit("mission-clock:changed", data);
  }

  private raiseClockAlert(remainingMs: number) {
    const minutes = minutesLeft(remainingMs);
    const unit = minutes === 1 ? "minuto" : "minutos";
    EventBus.emit("ui:toast-show", {
      message: `TEMPO CRÍTICO: restam ${minutes} ${unit}.`,
      duration: CLOCK_ALERT_TOAST_MS,
      tone: "alert",
    });
    AudioManager.playSfx("sfx.timer.alert");
  }

  /**
   * Freezes the player and the world, closes whatever panel held them and
   * plays the level's defeat video. Then hands the Game Over panel to
   * React. Its only button retries the level.
   */
  private openGameOver() {
    this.gameOver = "video";
    this.endBossAttempt(false);
    this.player.isInDialogue = true;
    this.player.setVelocity(0, 0);
    this.physics.pause();

    const ui = useGameUIStore.getState();
    if (this.activeRepair) {
      this.activeRepair = null;
      ui.closeRepair();
    }
    if (this.isLevelTransitionOpen) {
      this.isLevelTransitionOpen = false;
      this.pendingLevelId = null;
      ui.closeLevelTransition();
    }
    if (this.isBackpackOpen) {
      this.isBackpackOpen = false;
      ui.closeBackpack();
    }
    if (this.isBackpackTutorialOpen) {
      this.isBackpackTutorialOpen = false;
      ui.closeBackpackTutorial();
    }
    if (ui.badgeGalleryOpen) ui.setBadgeGalleryOpen(false);
    if (useDialogueStore.getState().dialogueOpen) {
      useDialogueStore.getState().closeDialogue();
    }

    const video = this.levelDef.defeatVideo;
    if (!video) {
      this.showGameOver();
      return;
    }
    this.playVideo(video, () => {
      this.playLevelMusic();
      this.showGameOver();
    });
  }

  private showGameOver() {
    this.gameOver = "shown";
    useGameUIStore.getState().openGameOver();
    EventBus.emit("game-over:open", undefined);
  }

  /** Tells the dialogue bubble where the camera is, to point at the speaker. */
  private syncDialogueCamera() {
    const cam = this.cameras.main;
    EventBus.emit("dialogue:camera-sync", {
      worldViewX: cam.worldView.x,
      worldViewY: cam.worldView.y,
      zoom: cam.zoom,
    });
  }

  private checkDialogState() {
    if (
      !this.isDialogueOpen &&
      !this.activeRepair &&
      !this.isLevelTransitionOpen &&
      !this.isLevelChoiceOpen &&
      !this.isBadgeGalleryOpen &&
      !this.isBackpackOpen &&
      !this.isBackpackTutorialOpen &&
      this.levelEnding === "none" &&
      this.gameOver === "none"
    ) {
      // A ride lets Marli go itself, once she steps out of the elevator.
      if (this.player && !this.player.isRiding) {
        this.player.isInDialogue = false;
      }
    }
  }

  private setupCollisions(
    colliders: Phaser.Tilemaps.TilemapLayer[],
    oneWayColliders: Phaser.Tilemaps.TilemapLayer[] = [],
  ) {
    this.colliders = colliders;
    colliders.forEach((layer) => {
      if (layer) {
        this.physics.add.collider(this.player, layer);
        for (const npc of this.npcs) {
          this.physics.add.collider(npc, layer);
        }
        for (const item of this.draggableItems) {
          this.physics.add.collider(item, layer);
        }
        for (const item of this.carryableItems) {
          this.physics.add.collider(item, layer);
        }
      }
    });

    oneWayColliders.forEach((layer) => {
      if (layer) {
        this.physics.add.collider(
          this.player,
          layer,
          undefined,
          () => {
            // Allow player to pass through one-way platforms when actively climbing
            if (this.player.isClimbingStairs) {
              return false;
            }
            return true;
          },
          this,
        );

        for (const npc of this.npcs) {
          this.physics.add.collider(npc, layer);
        }
        for (const item of this.draggableItems) {
          this.physics.add.collider(item, layer);
        }
        for (const item of this.carryableItems) {
          this.physics.add.collider(item, layer);
        }
      }
    });
  }

  private setupCameras(map?: Phaser.Tilemaps.Tilemap) {
    const cam = this.cameras.main;
    cam.setZoom(LayoutConfig.GAME.CAMERA.DEFAULT_ZOOM);
    if (map) {
      const worldWidth = map.widthInPixels * this.mapScale;
      const worldHeight = map.heightInPixels * this.mapScale;
      const zoom = LayoutConfig.GAME.CAMERA.DEFAULT_ZOOM;
      const boundsX = cameraAxisBounds(worldWidth, cam.width / zoom);
      const boundsY = cameraAxisBounds(worldHeight, cam.height / zoom);
      cam.setBounds(boundsX.start, boundsY.start, boundsX.size, boundsY.size);
      // Arcade Physics defaults world bounds to the base canvas size
      // (LayoutConfig.GAME.WIDTH/HEIGHT) unless set explicitly, which is far
      // smaller than the scaled level — sync it so setCollideWorldBounds
      // actually clamps against the full level instead of a tiny top-left box.
      this.physics.world.setBounds(0, 0, worldWidth, worldHeight);
    }
    this.cameras.main.startFollow(
      this.player,
      true,
      0.2,
      0.2,
      0,
      resolveFollowOffsetY(this.cameras.main, this.player),
    );
    if (this.irisOpenOnCreate) {
      const guide = this.mariaGuide;
      if (guide) {
        // Sof-IA shows up once the opening circle reaches her and hands the
        // mission out as soon as she is there. Marli waits until the walk
        // up to Sof-IA starts, or until the circle is open at the latest.
        this.player.isHeld = true;
        guide.hide();
        this.time.delayedCall(SOFIA_APPEAR_DELAY_MS, () => guide.appear());
      }
      new IrisTransition(this, this.player).open(
        LEVEL_TRANSITION_IRIS_MS,
        () => {
          // Only the hold for Sof-IA ends here. Rodrigo's call in the
          // office holds Marli until she hangs up.
          if (guide) this.player.isHeld = false;
          // The clock starts once the circle is open.
          this.startMissionClock();
        },
      );
    }
    this.levelManager.updateProgress();
  }

  update(_time: number, delta: number) {
    this.advanceMissionClock(delta);
    this.laserSystem?.update(delta);
    // After the lasers, so a beam it meets is the one of this frame.
    this.bossSystem?.update(delta);

    const NOMINAL_DT = 1000 / 60;
    const dtClamped = Math.min(delta, 50);
    const adjusted = 1 - (1 - 0.2) ** (dtClamped / NOMINAL_DT);
    this.cameras.main.lerp.set(adjusted, adjusted);

    // Re-resolved every frame: the affordable offset depends on the current
    // frame's sprite height.
    if (this.player) {
      this.cameras.main.followOffset.y = resolveFollowOffsetY(
        this.cameras.main,
        this.player,
      );
    }

    if (this.isDialogueOpen) this.syncDialogueCamera();

    this.effects.updateScoreFeedback(
      this.player.x,
      this.player.y,
      this.player.displayHeight,
    );

    if (this.player && this.hintKeySystem) {
      // The walk up to Sof-IA and a hold ignore E, so they hide the hints too.
      const isPanelOpen =
        this.player.isApproaching ||
        this.player.isHeld ||
        this.isDialogueOpen ||
        this.activeRepair !== null ||
        this.isLevelTransitionOpen ||
        this.isLevelChoiceOpen ||
        this.isBadgeGalleryOpen ||
        this.isBackpackOpen ||
        this.isBackpackTutorialOpen ||
        this.levelEnding !== "none" ||
        this.gameOver !== "none";
      const isPlayerBusy = this.player.isGrabbing || this.player.isCarrying;
      const body = this.player.body as Phaser.Physics.Arcade.Body;

      // A ride moves the disabled body to the other elevator before Marli
      // steps out, so no coin counts until she is out.
      this.aiTokens?.update(this.player.isRiding || !body.enable ? null : body);
      if (!this.player.isRiding && body.enable) {
        this.syncPlayerFloor(body.center.y);
      }

      this.contextBlocks?.update(
        this.player.x,
        body.bottom,
        isPanelOpen || this.player.isInDialogue,
      );
      this.weightButtons?.update(
        this.player.isRiding || !body.enable ? null : body,
        this.contextBlocks?.weight ?? 0,
      );

      this.hintKeySystem.update(
        this.player.x,
        this.player.y,
        body,
        isPanelOpen,
        this.player.isGrabbing,
        this.player.isCarrying,
      );

      if (this.tutorialSystem) {
        this.tutorialSystem.update(this.player.x, this.player.y, isPlayerBusy);
      }
    }
  }

  public getLevelId(): string {
    return this.levelId;
  }

  public showSpotlightBeam() {
    this.effects.showSpotlightBeam();
  }

  public playConfettiBurst(px: number, py: number) {
    this.effects.playConfettiBurst(px, py);
  }

  public getScoringPayload(): ScoringPayload {
    return this.scoreManager.getPayload();
  }

  public getMissionStepProgress(
    missionId: string,
  ): { filled: number; total: number }[] {
    const def = MissionRegistry[missionId];
    if (!def) return [];

    return def.steps.map((step) => {
      if (step.progressGetter) {
        return step.progressGetter();
      }
      if (step.categoryType) {
        return this.placeholderSystem.getCategoryProgress(step.categoryType);
      }
      return { filled: 0, total: 0 };
    });
  }

  public shakeHorizontal(duration = 400, intensity = 0.05) {
    this.effects.shakeHorizontal(duration, intensity);
  }

  private handleItemDropped(item: DraggableItem | CarryableItem) {
    // A floor's kiosk docks on its chargers and its chips go in its
    // socket, not in a placeholder. A carried item is judged from the player's
    // feet, since it is held far above them.
    const body = this.player.body as Phaser.Physics.Arcade.Body | null;
    const feet = { x: this.player.x, y: body ? body.bottom : this.player.y };
    if (this.floorPuzzles.some((puzzle) => puzzle.handleDrop(item, feet))) {
      return;
    }

    const result = this.placeholderSystem.handleDrop(item);

    if (result.snapped || result.mismatch) {
      this.mechanicsManager
        .getHandler(item.interactiveType)
        ?.handleDropResult?.(this, result);

      if (result.snapped) {
        this.showSpotlightBeam();

        if (result.placeholder) {
          this.playConfettiBurst(
            result.placeholder.area.centerX,
            result.placeholder.area.centerY,
          );
        }
      }
    }
  }
}
