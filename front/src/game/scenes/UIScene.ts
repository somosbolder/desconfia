import * as Phaser from "phaser";
import { Scene } from "phaser";
import posthog from "posthog-js";
import { EventBus } from "../../shared/events/event-bus";
import { useGameUIStore } from "../../ui/state/game-ui-store";
import { AudioManager } from "../audio";
import { GameEvents } from "../constants/GameEvents";
import { Actions } from "../constants/KeyBindings";
import { LayoutConfig } from "../constants/LayoutConfig";
import { SceneNames } from "../constants/SceneNames";
import type { QuestManager } from "../objects/QuestManager";
import { CallbackRegistry } from "../systems/CallbackRegistry";
import { onKeyDown, registerScene } from "../systems/InputManager";
import type { PlaceholderSystem } from "../systems/PlaceholderSystem";
import type { UIInitData } from "../types/GameDataTypes";
import type { Game } from "./Game";

export class UIScene extends Scene {
  private questManager!: QuestManager;
  private placeholderSystem!: PlaceholderSystem;

  private root!: Phaser.GameObjects.Container;
  private callbackRegistry!: CallbackRegistry;
  private dialogueEndHandled: boolean = false;
  private dialogueActive: boolean = false;
  private isConfirmationPending: boolean = false;

  private activeInteractionPrompts: Set<Phaser.GameObjects.GameObject> =
    new Set();

  constructor() {
    super(SceneNames.UI);
  }

  init(data: UIInitData) {
    this.questManager = data.questManager;
    this.placeholderSystem = data.placeholderSystem;

    this.activeInteractionPrompts.clear();
  }

  create() {
    this.root = this.add.container(-20, 0);
    this.root.setDepth(LayoutConfig.UI.DEPTHS.ROOT);

    this.callbackRegistry = new CallbackRegistry();
    this.callbackRegistry.setupListeners();

    this.setupEventListeners();
    this.setupKeyboardListeners();
    registerScene(this);

    this.layout();
  }

  private setupEventListeners() {
    const gameScene = this.scene.get(SceneNames.GAME) as unknown as Game;

    gameScene.events.on(
      GameEvents.SHOW_DIALOGUE_REQUEST,
      (
        lines: string[],
        onComplete?: () => void,
        worldPosition?: { x: number; y: number },
      ) => {
        const callbackId = crypto.randomUUID();
        if (onComplete) {
          this.callbackRegistry.registerDialogue(callbackId, onComplete);
        }

        const pos = worldPosition ?? {
          x: gameScene.player.x,
          y: gameScene.player.y,
        };

        this.dialogueEndHandled = false;
        this.dialogueActive = true;
        gameScene.events.emit(GameEvents.DIALOGUE_STARTED);
        this.time.delayedCall(
          LayoutConfig.GAME.CAMERA.DIALOGUE_ZOOM_DURATION,
          () => {
            EventBus.emit("dialogue:show", {
              lines,
              callbackId,
              worldPosition: pos,
            });
          },
        );
      },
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
        const callbackId = crypto.randomUUID();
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
        this.dialogueActive = true;
        this.isConfirmationPending = true;
        gameScene.events.emit(GameEvents.DIALOGUE_STARTED);
        this.time.delayedCall(
          LayoutConfig.GAME.CAMERA.DIALOGUE_ZOOM_DURATION,
          () => {
            EventBus.emit("dialogue:confirm", {
              message,
              speakerName,
              callbackId,
              worldPosition: pos,
            });
          },
        );
      },
    );

    gameScene.events.on(
      GameEvents.SHOW_BADGE_TOAST,
      (badge: { name: string; icon_key: string }) => {
        EventBus.emit("ui:toast-show", {
          message: `Conquista Desbloqueada:\n${badge.name}`,
          duration: 4000,
          iconSrc: `data/badges/${badge.icon_key}.png`,
        });
      },
    );

    gameScene.events.on(
      GameEvents.INTERACTION_PROMPT_SHOWN,
      (obj: Phaser.GameObjects.GameObject) => {
        this.activeInteractionPrompts.add(obj);
      },
    );
    gameScene.events.on(
      GameEvents.INTERACTION_PROMPT_HIDDEN,
      (obj: Phaser.GameObjects.GameObject) => {
        this.activeInteractionPrompts.delete(obj);
      },
    );

    const unsubDialogueCompleted = EventBus.on("dialogue:completed", () => {
      if (this.dialogueEndHandled) return;
      if (this.isConfirmationPending) {
        this.isConfirmationPending = false;
        return;
      }
      this.dialogueEndHandled = true;
      this.dialogueActive = false;
      gameScene.events.emit(GameEvents.DIALOGUE_ENDED, { dismissed: false });
    });

    const unsubDialogueDismissed = EventBus.on("dialogue:dismissed", () => {
      if (this.dialogueEndHandled) return;
      this.dialogueEndHandled = true;
      this.dialogueActive = false;
      gameScene.events.emit(GameEvents.DIALOGUE_ENDED, { dismissed: true });
    });

    const unsubDialogueDequeueStarted = EventBus.on(
      "dialogue:dequeue-started",
      () => {
        this.dialogueEndHandled = false;
        this.dialogueActive = true;
        gameScene.events.emit(GameEvents.DIALOGUE_STARTED);
      },
    );

    // UI Sound Effects
    const unsubSoundClick = EventBus.on("ui:sound-click", () => {
      AudioManager.playSfx("sfx.ui.click");
    });

    const unsubSoundHover = EventBus.on("ui:sound-hover", () => {
      AudioManager.playSfx("sfx.ui.hover");
    });

    const unsubSoundModalOpen = EventBus.on("ui:sound-modal-open", () => {
      AudioManager.playSfx("sfx.ui.modal_open");
    });

    const unsubSoundModalClose = EventBus.on("ui:sound-modal-close", () => {
      AudioManager.playSfx("sfx.ui.modal_close");
    });

    const unsubSoundBadgeUnlock = EventBus.on("ui:sound-badge-unlock", () => {
      AudioManager.playSfx("sfx.badge.unlock");
    });

    const unsubSoundLevelComplete = EventBus.on(
      "ui:sound-level-complete",
      () => {
        AudioManager.playSfx("sfx.level.complete");
      },
    );

    const unsubSoundGeniusNote = EventBus.on(
      "ui:sound-genius-note",
      ({ color }) => {
        AudioManager.playSfx(`sfx.genius.${color}`);
      },
    );

    // Badge unlock sound (triggered by BadgeSystem)
    const unsubBadgeUnlocked = EventBus.on("badge:unlocked", () => {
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
      unsubSoundClick();
      unsubSoundHover();
      unsubSoundModalOpen();
      unsubSoundModalClose();
      unsubSoundBadgeUnlock();
      unsubSoundLevelComplete();
      unsubSoundGeniusNote();
      unsubBadgeUnlocked();
      this.callbackRegistry.cleanup();

      if (gameScene?.events) {
        gameScene.events.off(GameEvents.SHOW_DIALOGUE_REQUEST);
        gameScene.events.off(GameEvents.SHOW_CONFIRMATION_REQUEST);
        gameScene.events.off(GameEvents.INTERACTION_PROMPT_SHOWN);
        gameScene.events.off(GameEvents.INTERACTION_PROMPT_HIDDEN);
        gameScene.events.off(GameEvents.SHOW_BADGE_TOAST);
      }
    });
  }

  private setupKeyboardListeners() {
    onKeyDown(this, Actions.TOGGLE_BADGE_GALLERY, () => {
      EventBus.emit("ui:badge-gallery-toggle", { open: true });
    });

    onKeyDown(this, Actions.TOGGLE_CONTROLS, () => {
      this.toggleControls();
    });
  }

  private layout() {
    const { width: w, height: h } = this.scale;
    this.cameras.main.setSize(w, h);
  }

  private toggleControls() {
    const currentOpen = useGameUIStore.getState().controlsOpen;
    const newOpen = !currentOpen;

    if (newOpen && !this.canShowOverlay()) return;

    EventBus.emit("ui:controls-overlay", { open: newOpen });

    if (newOpen) {
      posthog.capture("settings_opened", {
        from_screen: "game",
      });
    }
  }

  private canShowOverlay(): boolean {
    if (this.activeInteractionPrompts.size > 0) return false;
    if (this.dialogueActive) return false;

    return true;
  }
}
