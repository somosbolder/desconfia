import { create } from "zustand";
import type { BadgeConfig } from "@/game/types/BadgeTypes";
import type { UserProgressState } from "@/game/types/ProgressionTypes";
import { BADGE_CATALOG } from "../../lib/badgeCatalog";
import { getGuestBadgeIds } from "../../lib/badgesStorage";
import { createId } from "../../lib/createId";
import { getGuestSessionId } from "../../lib/guestSession";

let loadGeneration = 0;

export { useDialogueStore } from "./dialogue-store";

const MAX_VISIBLE_TOASTS = 5;
const MIN_TOAST_DURATION = 1000;
const MAX_TOAST_DURATION = 10000;

export interface ToastEntry {
  id: string;
  message: string;
  duration: number;
  tone: ToastTone;
  exiting: boolean;
}

/**
 * The badge popup. Badges unlocked while it is on screen join it, so the
 * badges a level's end unlocks together show as one popup.
 */
export interface BadgeAnnouncement {
  id: string;
  /** Catalog ids, in unlock order. */
  badgeIds: string[];
  exiting: boolean;
}

import type { AiChatBundle } from "@/shared/aiChat/content";
import type { DialogueLine } from "@/shared/dialogue/speakerLine";
import type {
  AiTokenShortfallData,
  AiTokensData,
  BackpackBlock,
  BackpackState,
  BossHealthData,
  CutsceneData,
  LevelResult,
  MissionClockData,
  PlayerFloorData,
  ToastTone,
} from "@/shared/events/game-events";
import type { RepairContentBundle, RepairKind } from "@/shared/repairs/content";
import type { IntroConfig } from "@/ui/intro/types";

export interface ActiveRepair {
  instanceId: string;
  kind: RepairKind;
  content: RepairContentBundle;
  /** Lines said on the terminal's floor so far, oldest first. */
  history: DialogueLine[];
  /**
   * Context blocks inserted in the terminal when it opened. Only the Fase 2
   * block terminals read them.
   */
  blocks?: readonly BackpackBlock[];
}

export interface LevelTransition {
  targetLevelId: string;
  /** Conversation shown before the level, or null to only confirm. */
  chat: AiChatBundle | null;
}

export const UI_Z_INDEX = {
  OVERLAY: 10,
} as const;

export interface QuestStep {
  text: string;
  infoKey?: string;
  done: boolean;
  filled?: number;
  total?: number;
}

export interface MissionProgress {
  missionId: string;
  title: string;
  steps: QuestStep[];
}

export interface CollectibleEntry {
  id: string;
  name: string;
  collected: boolean;
  category: string;
  educational?: { description: string; medium?: string; opinion?: string };
  metadata?: { title: string; author?: string; year?: string; place?: string };
}

export interface GameUIState {
  /** The loading screen covers the game. */
  loading: boolean;
  /** The pause menu is open, and the game waits behind it. */
  pauseOpen: boolean;
  /** The office computer's level choice is open. The pause waits behind it. */
  levelChoiceOpen: boolean;
  /** The level is a phase, which the pause menu can leave for the office. */
  isPhase: boolean;
  gameStarted: boolean;
  stars: number;
  totalStars: number;
  score: number;
  missions: MissionProgress[];
  collectibles: CollectibleEntry[];
  toasts: ToastEntry[];
  badgeAnnouncement: BadgeAnnouncement | null;
  badgeGalleryOpen: boolean;
  badges: BadgeConfig[];
  unlockedBadgeIds: string[];
  badgeError: string | null;
  progression: UserProgressState | null;
  introData: { levelId: string; config: IntroConfig } | null;
  activeRepair: ActiveRepair | null;
  /** The open AI terminal and the level it leads to, or null when closed. */
  levelTransition: LevelTransition | null;
  /** The result of the level just completed, or null when not showing. */
  levelResult: LevelResult | null;
  /** The credits roll over the game, from the last level or the pause menu. */
  creditsOpen: boolean;
  /** Partial repair state per placeholder, so closing a terminal keeps it. */
  repairProgress: Record<string, unknown>;
  /** The countdown of a timed level, or null when the level has none. */
  missionClock: MissionClockData | null;
  /** The clock ran out and the Game Over panel is showing. */
  gameOver: boolean;
  /** What Marli carries, or null in a level without context blocks. */
  backpack: BackpackState | null;
  backpackOpen: boolean;
  /** The tutorial on picking up and dropping blocks is showing. */
  backpackTutorialOpen: boolean;
  /** Whether Marli stands where the backpack opens: a floor with blocks. */
  backpackUsable: boolean;
  /** Marli's AI tokens, or null in a level without them. */
  aiTokens: AiTokensData | null;
  /** Tokens missing for the elevator up from Marli's floor, or null. */
  aiTokenShortfall: AiTokenShortfallData | null;
  /** The floor Marli is on, or null in a level without floors. */
  playerFloor: PlayerFloorData | null;
  /** The life of the boss Marli fights, or null while none fights. */
  bossHealth: BossHealthData | null;
  /**
   * The full-screen video before the level, or null when none shows.
   * `playing` turns true once the loading screen is gone.
   */
  cutscene: (CutsceneData & { playing: boolean }) | null;

  setLoading: (loading: boolean) => void;
  setPauseOpen: (open: boolean) => void;
  setLevelChoiceOpen: (open: boolean) => void;
  setIsPhase: (isPhase: boolean) => void;
  setGameStarted: (started: boolean) => void;
  startGame: () => void;
  endGame: () => void;
  setStars: (current: number, total: number) => void;
  setScore: (score: number) => void;
  setMissions: (missions: MissionProgress[]) => void;
  addOrUpdateMission: (
    missionId: string,
    title: string,
    collectedInfos: string[],
    totalSteps: number,
    steps?: { infoKey: string; text: string }[],
    stepProgress?: { filled: number; total: number }[],
  ) => void;
  updateMissionStep: (
    missionId: string,
    stepIndex: number,
    done: boolean,
  ) => void;
  setCollectibles: (entries: CollectibleEntry[]) => void;
  collectItem: (itemId: string) => void;
  addToast: (message: string, duration: number, tone?: ToastTone) => void;
  dismissToast: (id: string) => void;
  removeToast: (id: string) => void;
  /** Shows the badge, in the popup on screen if one is not leaving. */
  announceBadge: (badgeId: string) => void;
  /** Starts the popup's exit. */
  dismissBadgeAnnouncement: (id: string) => void;
  /** Drops the popup once its exit played. */
  removeBadgeAnnouncement: (id: string) => void;
  setBadgeGalleryOpen: (open: boolean) => void;
  setBadgeData: (badges: BadgeConfig[], unlockedIds: string[]) => void;
  loadBadgeData: () => Promise<void>;
  addUnlockedBadge: (badgeId: string) => void;
  setProgression: (state: UserProgressState) => void;
  setIntroData: (data: { levelId: string; config: IntroConfig } | null) => void;
  openRepair: (repair: ActiveRepair) => void;
  closeRepair: () => void;
  openLevelTransition: (transition: LevelTransition) => void;
  closeLevelTransition: () => void;
  openLevelResult: (result: LevelResult) => void;
  closeLevelResult: () => void;
  openCredits: () => void;
  closeCredits: () => void;
  setRepairProgress: (instanceId: string, progress: unknown) => void;
  /** Drops one terminal's progress, so its panel starts over. */
  clearRepairProgress: (instanceId: string) => void;
  resetRepairs: () => void;
  setMissionClock: (clock: MissionClockData | null) => void;
  openGameOver: () => void;
  closeGameOver: () => void;
  setBackpack: (backpack: BackpackState | null) => void;
  openBackpack: () => void;
  closeBackpack: () => void;
  openBackpackTutorial: () => void;
  closeBackpackTutorial: () => void;
  setBackpackUsable: (usable: boolean) => void;
  setAiTokens: (aiTokens: AiTokensData | null) => void;
  setAiTokenShortfall: (shortfall: AiTokenShortfallData | null) => void;
  setPlayerFloor: (floor: PlayerFloorData | null) => void;
  setBossHealth: (health: BossHealthData | null) => void;
  openCutscene: (cutscene: CutsceneData) => void;
  playCutscene: () => void;
  closeCutscene: () => void;
}

export const useGameUIStore = create<GameUIState>()((set, get) => {
  return {
    loading: true,
    pauseOpen: false,
    levelChoiceOpen: false,
    isPhase: false,
    gameStarted: false,
    stars: 0,
    totalStars: 0,
    score: 0,
    missions: [],
    collectibles: [],
    toasts: [],
    badgeAnnouncement: null,
    badgeGalleryOpen: false,
    badges: [],
    unlockedBadgeIds: [],
    badgeError: null,
    progression: null,
    introData: null,
    activeRepair: null,
    levelTransition: null,
    levelResult: null,
    creditsOpen: false,
    repairProgress: {},
    missionClock: null,
    gameOver: false,
    backpack: null,
    backpackOpen: false,
    backpackTutorialOpen: false,
    backpackUsable: false,
    aiTokens: null,
    aiTokenShortfall: null,
    playerFloor: null,
    bossHealth: null,
    cutscene: null,

    setLoading: (loading) => set({ loading }),
    setPauseOpen: (open) => set({ pauseOpen: open }),
    setLevelChoiceOpen: (open) => set({ levelChoiceOpen: open }),
    setIsPhase: (isPhase) => set({ isPhase }),
    setGameStarted: (started) => set({ gameStarted: started }),
    startGame: () => {
      const { gameStarted } = get();
      if (!gameStarted) {
        set({ gameStarted: true });
      }
    },
    endGame: () => {
      const { gameStarted } = get();
      if (gameStarted) {
        // When leaving a level, ensure no level-scoped UI leaks
        // into the next level load (missions, collectibles, panels).
        set({
          gameStarted: false,
          pauseOpen: false,
          levelChoiceOpen: false,
          score: 0,
          missions: [],
          collectibles: [],
        });
      }
    },
    setStars: (current, total) => set({ stars: current, totalStars: total }),
    setScore: (score) => set({ score }),
    setMissions: (missions) => set({ missions }),
    addOrUpdateMission: (
      missionId,
      title,
      collectedInfos,
      totalSteps,
      steps,
      stepProgress,
    ) =>
      set((s) => {
        const progress = stepProgress ?? [];
        const buildSteps = (_existing?: MissionProgress) =>
          Array.from({ length: totalSteps }, (_, i) => ({
            text:
              steps?.[i]?.text || _existing?.steps[i]?.text || `Etapa ${i + 1}`,
            infoKey: steps?.[i]?.infoKey,
            done: steps?.[i]?.infoKey
              ? collectedInfos.includes(steps[i]?.infoKey ?? "")
              : false,
            filled: progress[i]?.filled,
            total: progress[i]?.total,
          }));

        const existing = s.missions.find((m) => m.missionId === missionId);
        if (existing) {
          return {
            missions: s.missions.map((m) =>
              m.missionId === missionId ? { ...m, steps: buildSteps(m) } : m,
            ),
          };
        }
        return {
          missions: [...s.missions, { missionId, title, steps: buildSteps() }],
        };
      }),
    updateMissionStep: (missionId, stepIndex, done) =>
      set((s) => ({
        missions: s.missions.map((m) =>
          m.missionId === missionId
            ? {
                ...m,
                steps: m.steps.map((step, i) =>
                  i === stepIndex ? { ...step, done } : step,
                ),
              }
            : m,
        ),
      })),
    setCollectibles: (collectibles) => set({ collectibles }),
    collectItem: (itemId) =>
      set((s) => ({
        collectibles: s.collectibles.map((c) =>
          c.id === itemId ? { ...c, collected: true } : c,
        ),
      })),
    addToast: (message, duration, tone = "info") =>
      set((s) => {
        const clampedDuration = Math.max(
          MIN_TOAST_DURATION,
          Math.min(duration, MAX_TOAST_DURATION),
        );
        const newEntry: ToastEntry = {
          id: createId(),
          message,
          duration: clampedDuration,
          tone,
          exiting: false,
        };
        return {
          toasts: [...s.toasts.slice(-(MAX_VISIBLE_TOASTS - 1)), newEntry],
        };
      }),
    dismissToast: (id) =>
      set((s) => ({
        toasts: s.toasts.map((t) =>
          t.id === id ? { ...t, exiting: true } : t,
        ),
      })),
    removeToast: (id) =>
      set((s) => ({
        toasts: s.toasts.filter((t) => t.id !== id),
      })),
    announceBadge: (badgeId) =>
      set((s) => {
        const current = s.badgeAnnouncement;
        if (current && !current.exiting) {
          if (current.badgeIds.includes(badgeId)) return {};
          return {
            badgeAnnouncement: {
              ...current,
              badgeIds: [...current.badgeIds, badgeId],
            },
          };
        }
        return {
          badgeAnnouncement: {
            id: createId(),
            badgeIds: [badgeId],
            exiting: false,
          },
        };
      }),
    dismissBadgeAnnouncement: (id) =>
      set((s) =>
        s.badgeAnnouncement?.id === id
          ? { badgeAnnouncement: { ...s.badgeAnnouncement, exiting: true } }
          : {},
      ),
    removeBadgeAnnouncement: (id) =>
      set((s) =>
        s.badgeAnnouncement?.id === id ? { badgeAnnouncement: null } : {},
      ),
    setBadgeGalleryOpen: (open) => {
      set({ badgeGalleryOpen: open, badgeError: null });
      if (open) {
        const state = useGameUIStore.getState();
        void state.loadBadgeData();
      }
    },
    setBadgeData: (badges, unlockedIds) =>
      set({ badges, unlockedBadgeIds: unlockedIds }),
    loadBadgeData: async () => {
      const gen = ++loadGeneration;
      try {
        const guestId = getGuestSessionId();
        const allBadges = BADGE_CATALOG;
        const unlockedIds = guestId ? getGuestBadgeIds(guestId) : [];

        if (gen !== loadGeneration) return;
        set({
          badges: allBadges,
          unlockedBadgeIds: unlockedIds,
          badgeError: null,
        });
      } catch (e) {
        if (gen !== loadGeneration) return;
        console.error("[BadgeGallery] Error loading badges", e);
        set({ badgeError: "Nao foi possivel carregar as conquistas." });
      }
    },
    addUnlockedBadge: (badgeId) =>
      set((s) => {
        if (s.unlockedBadgeIds.includes(badgeId)) return s;
        return { unlockedBadgeIds: [...s.unlockedBadgeIds, badgeId] };
      }),
    setProgression: (state) => set({ progression: state }),
    setIntroData: (data) => set({ introData: data }),
    openRepair: (repair) => set({ activeRepair: repair }),
    closeRepair: () => set({ activeRepair: null }),
    openLevelTransition: (transition) => set({ levelTransition: transition }),
    closeLevelTransition: () => set({ levelTransition: null }),
    openLevelResult: (result) => set({ levelResult: result }),
    closeLevelResult: () => set({ levelResult: null }),
    openCredits: () => set({ creditsOpen: true }),
    closeCredits: () => set({ creditsOpen: false }),
    setRepairProgress: (instanceId, progress) =>
      set((s) => ({
        repairProgress: { ...s.repairProgress, [instanceId]: progress },
      })),
    clearRepairProgress: (instanceId) =>
      set((s) => {
        const { [instanceId]: _dropped, ...rest } = s.repairProgress;
        return { repairProgress: rest };
      }),
    resetRepairs: () => set({ activeRepair: null, repairProgress: {} }),
    setMissionClock: (clock) => set({ missionClock: clock }),
    openGameOver: () => set({ gameOver: true }),
    closeGameOver: () => set({ gameOver: false }),
    // A level without a backpack has nothing to show open.
    setBackpack: (backpack) =>
      set((s) => ({
        backpack,
        backpackOpen: backpack !== null && s.backpackOpen,
      })),
    openBackpack: () => set({ backpackOpen: true }),
    closeBackpack: () => set({ backpackOpen: false }),
    openBackpackTutorial: () => set({ backpackTutorialOpen: true }),
    closeBackpackTutorial: () => set({ backpackTutorialOpen: false }),
    setBackpackUsable: (backpackUsable) => set({ backpackUsable }),
    setAiTokens: (aiTokens) => set({ aiTokens }),
    setAiTokenShortfall: (aiTokenShortfall) => set({ aiTokenShortfall }),
    setPlayerFloor: (playerFloor) => set({ playerFloor }),
    setBossHealth: (bossHealth) => set({ bossHealth }),
    openCutscene: (cutscene) =>
      set({ cutscene: { ...cutscene, playing: false } }),
    playCutscene: () =>
      set((s) =>
        s.cutscene ? { cutscene: { ...s.cutscene, playing: true } } : s,
      ),
    closeCutscene: () => set({ cutscene: null }),
  };
});
