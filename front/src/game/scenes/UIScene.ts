import * as Phaser from "phaser";
import { Scene } from "phaser";
import { badgeIconPath } from "@/lib/badgeCatalog";
import { createId } from "@/lib/createId";
import { EventBus } from "../../shared/events/event-bus";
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
import { PLAYER_NAME } from "../utils/DialogueSpeaker";
import type { Game } from "./Game";

export class UIScene extends Scene {
  private questManager!: QuestManager;
  private placeholderSystem!: PlaceholderSystem;

  private root!: Phaser.GameObjects.Container;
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
        const callbackId = createId();
        if (onComplete) {
          this.callbackRegistry.registerDialogue(callbackId, onComplete);
        }

        const pos = worldPosition ?? {
          x: gameScene.player.x,
          y: gameScene.player.y,
        };

        this.dialogueEndHandled = false;
        gameScene.events.emit(GameEvents.DIALOGUE_STARTED);
        this.time.delayedCall(
          LayoutConfig.GAME.CAMERA.DIALOGUE_ZOOM_DURATION,
          () => {
            EventBus.emit("dialogue:show", {
              lines,
              callbackId,
              worldPosition: pos,
              // Marli's lines point at her, wherever the rest points. The
              // dialogue froze her, so she stays put while it lasts.
              speakerPositions: {
                [PLAYER_NAME]: { x: gameScene.player.x, y: gameScene.player.y },
              },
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
          iconSrc: badgeIconPath(badge.icon_key),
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
      unsubBadgeUnlocked();
      this.callbackRegistry.cleanup();

      if (gameScene?.events) {
        gameScene.events.off(GameEvents.SHOW_DIALOGUE_REQUEST);
        gameScene.events.off(GameEvents.SHOW_CONFIRMATION_REQUEST);
        gameScene.events.off(GameEvents.SHOW_BADGE_TOAST);
      }
    });
  }

  private setupKeyboardListeners() {
    onKeyDown(this, Actions.TOGGLE_BADGE_GALLERY, () => {
      EventBus.emit("ui:badge-gallery-toggle", { open: true });
    });
  }

  private layout() {
    const { width: w, height: h } = this.scale;
    this.cameras.main.setSize(w, h);
  }
}
