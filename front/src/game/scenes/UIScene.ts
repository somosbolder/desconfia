import * as Phaser from "phaser";
import { Scene } from "phaser";
import { createId } from "@/lib/createId";
import type { DialogueLine } from "../../shared/dialogue/speakerLine";
import { EventBus } from "../../shared/events/event-bus";
import { AudioManager } from "../audio";
import { GameEvents } from "../constants/GameEvents";
import { Actions } from "../constants/KeyBindings";
import { LayoutConfig } from "../constants/LayoutConfig";
import { SceneNames } from "../constants/SceneNames";
import {
  type LevelChoiceLayout,
  LevelChoiceMenu,
  type LevelChoiceOption,
  type LevelChoiceSnapshot,
} from "../objects/LevelChoiceMenu";
import type { QuestManager } from "../objects/QuestManager";
import { CallbackRegistry } from "../systems/CallbackRegistry";
import { onKeyDown, registerScene } from "../systems/InputManager";
import type { PlaceholderSystem } from "../systems/PlaceholderSystem";
import type { UIInitData } from "../types/GameDataTypes";
import type { Game } from "./Game";

/**
 * Badge unlocks closer than this, in ms, play one sound. A level's end
 * unlocks its badges in the same frame.
 */
const BADGE_SOUND_GAP_MS = 500;

export class UIScene extends Scene {
  private questManager!: QuestManager;
  private placeholderSystem!: PlaceholderSystem;

  private root!: Phaser.GameObjects.Container;
  private levelChoice!: LevelChoiceMenu;
  private callbackRegistry!: CallbackRegistry;
  private dialogueEndHandled: boolean = false;
  private isConfirmationPending: boolean = false;

  constructor() {
    super(SceneNames.UI);
  }

  init(data: UIInitData) {
    this.questManager = data.questManager;
    this.placeholderSystem = data.placeholderSystem;
  }

  create() {
    this.root = this.add.container(-20, 0);
    this.root.setDepth(LayoutConfig.UI.DEPTHS.ROOT);

    this.callbackRegistry = new CallbackRegistry();
    this.callbackRegistry.setupListeners();

    const gameScene = this.scene.get(SceneNames.GAME) as unknown as Game;
    this.levelChoice = new LevelChoiceMenu(this, {
      onPick: (levelId) =>
        gameScene.events.emit(GameEvents.LEVEL_CHOICE_PICKED, levelId),
      onCancel: () => gameScene.events.emit(GameEvents.LEVEL_CHOICE_CANCELLED),
    });
    this.setupLevelChoiceInput();
    this.setupEventListeners();
    registerScene(this);

    this.layout();
  }

  private setupEventListeners() {
    const gameScene = this.scene.get(SceneNames.GAME) as unknown as Game;

    const onDialogueRequest = (
      lines: DialogueLine[],
      onComplete?: () => void,
      // Null when the other speakers have no place in the world: their
      // lines show at the top of the screen. Missing, the bubble points
      // at Marli.
      worldPosition?: { x: number; y: number } | null,
    ) => {
      const callbackId = createId();
      if (onComplete) {
        this.callbackRegistry.registerDialogue(callbackId, onComplete);
      }

      const pos =
        worldPosition === null
          ? undefined
          : (worldPosition ?? {
              x: gameScene.player.x,
              y: gameScene.player.y,
            });

      this.dialogueEndHandled = false;
      gameScene.events.emit(GameEvents.DIALOGUE_STARTED);
      EventBus.emit("dialogue:show", {
        lines,
        callbackId,
        worldPosition: pos,
        // Marli's lines point at her, wherever the rest points. The
        // dialogue froze her, so she stays put while it lasts.
        speakerPositions: {
          marli: { x: gameScene.player.x, y: gameScene.player.y },
        },
      });
    };
    gameScene.events.on(GameEvents.SHOW_DIALOGUE_REQUEST, onDialogueRequest);

    const onLevelChoiceRequest = (request: {
      options: LevelChoiceOption[];
      index: number;
    }) => this.levelChoice.show(request.options, request.index);
    gameScene.events.on(
      GameEvents.SHOW_LEVEL_CHOICE_REQUEST,
      onLevelChoiceRequest,
    );

    gameScene.events.on(
      GameEvents.SHOW_CONFIRMATION_REQUEST,
      (
        message: string,
        speakerName: string,
        onYes: () => void,
        onNo: () => void,
        worldPosition?: { x: number; y: number },
        onDismiss?: () => void,
      ) => {
        const callbackId = createId();
        this.callbackRegistry.registerConfirm(
          callbackId,
          onYes,
          onNo,
          onDismiss,
        );

        const pos = worldPosition ?? {
          x: gameScene.player.x,
          y: gameScene.player.y,
        };

        this.dialogueEndHandled = false;
        this.isConfirmationPending = true;
        gameScene.events.emit(GameEvents.DIALOGUE_STARTED);
        EventBus.emit("dialogue:confirm", {
          message,
          speakerName,
          callbackId,
          worldPosition: pos,
        });
      },
    );

    const unsubDialogueCompleted = EventBus.on("dialogue:completed", () => {
      if (this.dialogueEndHandled) return;
      if (this.isConfirmationPending) {
        this.isConfirmationPending = false;
        return;
      }
      this.dialogueEndHandled = true;
      gameScene.events.emit(GameEvents.DIALOGUE_ENDED, { dismissed: false });
    });

    const unsubDialogueDismissed = EventBus.on("dialogue:dismissed", () => {
      if (this.dialogueEndHandled) return;
      this.dialogueEndHandled = true;
      gameScene.events.emit(GameEvents.DIALOGUE_ENDED, { dismissed: true });
    });

    const unsubDialogueDequeueStarted = EventBus.on(
      "dialogue:dequeue-started",
      () => {
        this.dialogueEndHandled = false;
        gameScene.events.emit(GameEvents.DIALOGUE_STARTED);
      },
    );

    // UI Sound Effects
    const unsubSoundBadgeUnlock = EventBus.on("ui:sound-badge-unlock", () => {
      AudioManager.playSfx("sfx.badge.unlock");
    });

    const unsubSoundLevelComplete = EventBus.on(
      "ui:sound-level-complete",
      () => {
        AudioManager.playSfx("sfx.level.complete");
      },
    );

    // Badge unlock sound, from BadgeSystem. Badges unlocked together share
    // one popup, so they also share one sound.
    let lastBadgeSoundAt = Number.NEGATIVE_INFINITY;
    const unsubBadgeUnlocked = EventBus.on("badge:unlocked", () => {
      const now = performance.now();
      if (now - lastBadgeSoundAt < BADGE_SOUND_GAP_MS) return;
      lastBadgeSoundAt = now;
      AudioManager.playSfx("sfx.badge.unlock");
    });

    // Under Scale.FIT, this.scale.width/height stay fixed at the base game
    // resolution, so this recomputes the same layout on every resize.
    this.scale.on("resize", () => this.layout());

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off("resize");
      unsubDialogueCompleted();
      unsubDialogueDismissed();
      unsubDialogueDequeueStarted();
      unsubSoundBadgeUnlock();
      unsubSoundLevelComplete();
      unsubBadgeUnlocked();
      this.callbackRegistry.cleanup();

      if (gameScene?.events) {
        // Only this scene's handler: the Game scene also listens, to keep
        // each floor's lines for the terminal history. Every Game restart
        // relaunches this scene, which shuts it down first.
        gameScene.events.off(
          GameEvents.SHOW_DIALOGUE_REQUEST,
          onDialogueRequest,
        );
        gameScene.events.off(GameEvents.SHOW_CONFIRMATION_REQUEST);
        gameScene.events.off(
          GameEvents.SHOW_LEVEL_CHOICE_REQUEST,
          onLevelChoiceRequest,
        );
      }
    });
  }

  /**
   * The level choice's keys. Each handler acts only while the choice is open.
   * A pick or a cancel goes to the Game scene, which owns the locks.
   */
  private setupLevelChoiceInput() {
    onKeyDown(this, Actions.UI_NAV_UP, () => this.levelChoice.move(-1));
    onKeyDown(this, Actions.UI_NAV_DOWN, () => this.levelChoice.move(1));
    onKeyDown(this, Actions.CONFIRM, () => this.levelChoice.confirm());
    onKeyDown(this, Actions.CLOSE, () => this.levelChoice.cancel());
  }

  /** What the level choice shows now, for the browser tests. */
  levelChoiceState(): LevelChoiceSnapshot {
    return this.levelChoice.snapshot();
  }

  /** The level choice's size and row boxes, for the browser tests. */
  levelChoiceLayout(): LevelChoiceLayout {
    return this.levelChoice.layout();
  }

  private layout() {
    const { width: w, height: h } = this.scale;
    this.cameras.main.setSize(w, h);
  }
}
