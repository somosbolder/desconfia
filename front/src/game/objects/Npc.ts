import * as Phaser from "phaser";

import type { NpcDialogues } from "../types/GameDataTypes";
import { prependSpeaker } from "../utils/DialogueSpeaker";
import { InteractionComponent } from "./InteractionComponent";
import { NPC_ANIMS, NPC_ASSETS, NPC_PHYSICS, NPC_TALK } from "./NpcConfig";
import type { Player } from "./Player";

export interface NpcConfig {
  dialogues: NpcDialogues;
  name?: string;
}

/**
 * A character on the map. It only knows how to move between spots and be
 * talked to; what it says, and where it stands, comes from whoever sets
 * its talk handler.
 */
export class Npc extends Phaser.Physics.Arcade.Sprite {
  interaction: InteractionComponent;
  private exclamationIcon: Phaser.GameObjects.Image;
  private config: NpcConfig;
  private player: Player | null = null;
  private talkHandler: (() => void) | null = null;
  /** Talks on its own the next time the player comes in reach. */
  private autoTalk = false;
  /** Lines the player has not heard yet, which show the exclamation. */
  private news = false;
  /** Playing the disappear and appear animations of a move. */
  private moving = false;
  /** Counts moves, so a move that a newer one replaced stops midway. */
  private moveId = 0;
  /** An appear ended, and the auto talk has not checked it yet. */
  private appeared = false;

  static preload(scene: Phaser.Scene) {
    for (const sheet of [
      NPC_ASSETS.IDLE_SPRITESHEET,
      NPC_ASSETS.APPEAR_SPRITESHEET,
    ]) {
      scene.load.spritesheet(sheet.key, sheet.path, {
        frameWidth: sheet.frameWidth,
        frameHeight: sheet.frameHeight,
      });
    }
  }

  static createAnims(scene: Phaser.Scene) {
    if (!scene.anims.exists(NPC_ANIMS.IDLE.key)) {
      scene.anims.create({
        key: NPC_ANIMS.IDLE.key,
        frames: scene.anims.generateFrameNumbers(NPC_ANIMS.IDLE.spritesheet, {
          frames: [...NPC_ANIMS.IDLE.frames],
        }),
        frameRate: NPC_ANIMS.IDLE.frameRate,
        repeat: NPC_ANIMS.IDLE.repeat,
      });
    }

    // Without the sheet, the NPC just jumps between spots.
    const { APPEAR, DISAPPEAR } = NPC_ANIMS;
    if (!scene.textures.exists(APPEAR.spritesheet)) return;
    const frames = scene.anims.generateFrameNumbers(APPEAR.spritesheet);
    for (const [key, animFrames] of [
      [APPEAR.key, frames],
      [DISAPPEAR.key, [...frames].reverse()],
    ] as const) {
      if (scene.anims.exists(key)) continue;
      scene.anims.create({
        key,
        frames: [...animFrames],
        frameRate: APPEAR.frameRate,
        repeat: APPEAR.repeat,
      });
    }
  }

  constructor(scene: Phaser.Scene, x: number, y: number, config: NpcConfig) {
    super(scene, x, y, NPC_ASSETS.IDLE_SPRITESHEET.key);
    this.config = config;

    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.setDepth(20);
    this.setScale(NPC_PHYSICS.SCALE);
    this.setAlpha(NPC_PHYSICS.ALPHA);

    this.play(NPC_ANIMS.IDLE.key);

    this.interaction = new InteractionComponent(scene, this, {
      dialogueLines: [],
      onInteract: () => {
        if (this.isAvailable()) this.talk();
      },
      gapX: 0,
      gapY: NPC_PHYSICS.INTERACTION_GAP_Y,
    });

    this.exclamationIcon = scene.add
      .image(x, y + NPC_PHYSICS.EXCLAMATION_GAP_Y, "exclamation")
      .setScale(4)
      .setDepth(21)
      .setVisible(false);

    this.scene.events.on(Phaser.Scenes.Events.UPDATE, this.update, this);
    this.once(
      Phaser.GameObjects.Events.DESTROY,
      () => {
        this.scene.events.off(Phaser.Scenes.Events.UPDATE, this.update, this);
        this.exclamationIcon.destroy();
      },
      this,
    );

    if (config.name) {
      this.setData("name", config.name);
    }
  }

  public getName() {
    return this.config.name || "Mentor";
  }

  /** The NPC's presentation, with its name as the speaker. */
  public getIntroLines(): string[] {
    return this.prependName(this.config.dialogues.intro);
  }

  /** The NPC's farewell at the end of the level, with its name as the speaker. */
  public getOutroLines(): string[] {
    return this.prependName(this.config.dialogues.outro ?? []);
  }

  public setTalkHandler(handler: () => void) {
    this.talkHandler = handler;
  }

  public setAutoTalk(autoTalk: boolean) {
    this.autoTalk = autoTalk;
  }

  public setNews(news: boolean) {
    this.news = news;
  }

  /** Visible and not moving, so the player can talk to it. */
  public isAvailable(): boolean {
    return this.visible && !this.moving;
  }

  /** Move NPC (and related visuals/physics) to new world coordinates */
  public teleportTo(x: number, y: number) {
    this.setPosition(x, y);
    const body = this.body as Phaser.Physics.Arcade.Body | undefined;
    if (body) {
      try {
        body.reset(x, y);
      } catch (e) {
        console.warn("[Npc] Error resetting body:", e);
      }
    }
    if (this.exclamationIcon) {
      this.exclamationIcon.setPosition(x, y + NPC_PHYSICS.EXCLAMATION_GAP_Y);
    }
  }

  /**
   * Moves to a new spot. The disappear animation plays to the end where
   * the NPC stands, then the appear animation plays at the new spot. Both
   * play even off screen, so every move takes the same time. The NPC only
   * answers after both end. The player may walk past the spot while it
   * appears, so an auto talk then fires anywhere on screen. `onArrive`
   * runs once the NPC stands there and answers again. A newer move drops it.
   * A hidden NPC shows up at the new spot.
   */
  public moveTo(x: number, y: number, onArrive?: () => void) {
    const move = ++this.moveId;
    this.moving = true;
    this.playOnce(NPC_ANIMS.DISAPPEAR.key, move, () => {
      this.teleportTo(x, y);
      this.setVisible(true);
      this.playAppear(move, onArrive);
    });
  }

  /** Hides until `appear`, so the player sees it show up. */
  public hide() {
    this.setVisible(false);
  }

  /**
   * Plays the disappear animation where it stands, then hides until it
   * moves or appears again. `onGone` runs once it is hidden. A newer move
   * drops it.
   */
  public vanish(onGone?: () => void) {
    const move = ++this.moveId;
    this.moving = true;
    this.playOnce(NPC_ANIMS.DISAPPEAR.key, move, () => {
      this.moving = false;
      this.setVisible(false);
      onGone?.();
    });
  }

  /** Shows up where it stands, with the appear animation. */
  public appear() {
    this.setVisible(true);
    this.playAppear(++this.moveId);
  }

  /** Plays the appear animation. The NPC answers again once it ends. */
  private playAppear(move: number, onArrive?: () => void) {
    this.moving = true;
    this.faceThePlayer();
    this.playOnce(NPC_ANIMS.APPEAR.key, move, () => {
      this.moving = false;
      this.appeared = true;
      this.play(NPC_ANIMS.IDLE.key);
      onArrive?.();
    });
  }

  private isOnScreen(): boolean {
    return this.scene.cameras.main.worldView.contains(this.x, this.y);
  }

  /**
   * Talks on its own when it has to and the player can be talked to. It
   * waits for the player to be free, so an appear that ends while she is
   * busy, as in an elevator, still counts once she can talk.
   */
  private tryAutoTalk() {
    if (!this.isPlayerFree()) return;
    const appearedOnScreen = this.appeared && this.isOnScreen();
    this.appeared = false;
    if (
      this.autoTalk &&
      this.isAvailable() &&
      (this.isPlayerNear() || appearedOnScreen)
    ) {
      this.autoTalk = false;
      this.talk();
    }
  }

  /** The player is near enough for it to talk on its own. */
  private isPlayerNear(): boolean {
    const player = this.player;
    if (!player) return false;
    const distance = Phaser.Math.Distance.Between(
      this.x,
      this.y,
      player.x,
      player.y,
    );
    return distance <= NPC_TALK.AUTO_TALK_RANGE;
  }

  /** The player is out of any dialogue and not walking up to anyone. */
  private isPlayerFree(): boolean {
    const player = this.player;
    return player !== null && !player.isInDialogue && !player.isApproaching;
  }

  /**
   * Plays an animation once, then runs `done`. Without the animation, it
   * runs `done` right away. A newer move cancels `done`.
   */
  private playOnce(key: string, move: number, done: () => void) {
    if (!this.scene.anims.exists(key)) {
      done();
      return;
    }
    this.play(key);
    this.once(Phaser.Animations.Events.ANIMATION_COMPLETE_KEY + key, () => {
      if (move === this.moveId) done();
    });
  }

  /** Back to the idle loop, unless it is moving. */
  public playIdle() {
    if (!this.moving) this.play(NPC_ANIMS.IDLE.key, true);
  }

  /** Gives the NPC's name to its lines. Marli's replies keep her name. */
  public prependName(lines: readonly string[]): string[] {
    const name = this.config.name;
    if (!name) return [...lines];
    return prependSpeaker(name, lines);
  }

  /**
   * Turns to the player, who walks up to `NPC_TALK.DISTANCE` from it and
   * turns to it, then talks. With nothing to say, it only turns.
   */
  private talk() {
    this.faceThePlayer();
    const player = this.player;
    if (!player || !this.talkHandler) return;
    player.approach(this, NPC_TALK.DISTANCE, () => {
      // It may have left for another spot while she walked.
      if (!this.isAvailable()) return;
      this.faceThePlayer();
      this.talkHandler?.();
    });
  }

  setPlayerTracking(player: Player) {
    this.player = player;
    this.interaction.setPlayerTracking(player);
    this.faceThePlayer();
  }

  /** Orient the NPC to look towards the player's current position. */
  private faceThePlayer() {
    if (this.player) {
      this.setFlipX(this.player.x < this.x);
    }
  }

  update(_ts: number, _dt: number) {
    this.interaction.update();

    const inReach = this.interaction.isPromptVisible;
    this.tryAutoTalk();

    // The talk keeps the player out of reach, so it hides the exclamation.
    this.exclamationIcon.setVisible(
      this.news && this.isAvailable() && !inReach && this.isPlayerFree(),
    );
  }
}
