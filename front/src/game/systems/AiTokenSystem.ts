import type * as Phaser from "phaser";

import { EventBus } from "../../shared/events/event-bus";
import type { AiTokensData } from "../../shared/events/game-events";
import { useGameUIStore } from "../../ui/state/game-ui-store";
import { AudioManager } from "../audio";
import {
  AI_TOKEN,
  AI_TOKEN_SHEET,
  AI_TOKEN_SPIN,
} from "../constants/AiTokenConfig";
import { coinHitbox, type Rect, type TokenSpot, touches } from "./aiTokens";

interface Coin {
  spot: TokenSpot;
  sprite: Phaser.GameObjects.Sprite;
  hitbox: Rect;
}

/** What the scene does when the tokens change. */
export interface AiTokenHooks {
  /**
   * After every pickup, spend and carry, and once at the start. `credited`
   * counts the carried tokens and those picked up here, and never drops.
   */
  onChange(credited: number, balance: number): void;
  /** Marli picked a token up. `balance` already counts it. */
  onCollect(spot: TokenSpot, balance: number): void;
}

/**
 * The AI tokens of a level. Marli collects one by touching it, with no key.
 * Sof-IA spends them on a terminal that costs tokens. The level starts with
 * the tokens the previous level ended with, the carried ones. The state
 * lives as long as the scene, so the balance holds across floors and starts
 * over with the level.
 */
export class AiTokenSystem {
  private readonly scene: Phaser.Scene;
  private readonly hooks: AiTokenHooks;
  /** The coins still on the map. */
  private coins: Coin[];
  /** Coins the map placed when the level began. */
  private readonly total: number;
  private collectedCount = 0;
  private carriedCount = 0;
  private spentCount = 0;

  constructor(
    scene: Phaser.Scene,
    spots: readonly TokenSpot[],
    hooks: AiTokenHooks,
  ) {
    this.scene = scene;
    this.hooks = hooks;
    this.total = spots.length;
    const spin = AiTokenSystem.ensureSpin(scene);
    this.coins = spots.map((spot, index) => {
      const sprite = scene.add
        .sprite(spot.x, spot.y, AI_TOKEN_SHEET.key, 0)
        .setOrigin(0.5, 1)
        .setScale(AI_TOKEN.SCALE)
        .setDepth(AI_TOKEN.DEPTH);
      // Each coin starts on another frame, so they do not spin in step.
      if (spin) {
        sprite.play({ key: spin, startFrame: index % AI_TOKEN_SHEET.frames });
      }
      const hitbox = coinHitbox(
        spot,
        AI_TOKEN.SCALE,
        AI_TOKEN.HITBOX_INSET_TEXELS,
      );
      return { spot, sprite, hitbox };
    });
    this.sync();
  }

  /**
   * The spin, made once per game. Animations outlive the scene, and one
   * made before its sheet loaded would stay empty for good.
   */
  private static ensureSpin(scene: Phaser.Scene): string | null {
    if (scene.anims.exists(AI_TOKEN_SPIN.key)) return AI_TOKEN_SPIN.key;
    if (!scene.textures.exists(AI_TOKEN_SHEET.key)) return null;
    scene.anims.create({
      key: AI_TOKEN_SPIN.key,
      frames: scene.anims.generateFrameNumbers(AI_TOKEN_SHEET.key, {
        start: 0,
        end: AI_TOKEN_SHEET.frames - 1,
      }),
      frameRate: AI_TOKEN_SPIN.frameRate,
      repeat: -1,
    });
    return AI_TOKEN_SPIN.key;
  }

  /** Tokens picked up in this level. It never drops, even after a spend. */
  get collected(): number {
    return this.collectedCount;
  }

  /** Whether Marli picked up every coin of the map. False on a map without any. */
  get allCollected(): boolean {
    return this.total > 0 && this.collectedCount >= this.total;
  }

  /** Tokens the level started with, from the previous level. */
  get carried(): number {
    return this.carriedCount;
  }

  /** Tokens Sof-IA spent in this level. */
  get spent(): number {
    return this.spentCount;
  }

  /**
   * Tokens Marli held in this level: the carried ones and those picked up.
   * It never drops, so the elevators that ask for tokens read it.
   */
  get credited(): number {
    return this.carriedCount + this.collectedCount;
  }

  /** Tokens Marli has: those she held, less those Sof-IA spent. */
  get balance(): number {
    return this.credited - this.spentCount;
  }

  /**
   * Sets the tokens the level starts with. The saved progress loads after
   * the scene builds the coins, so it comes in late.
   */
  setCarried(count: number) {
    const carried = Math.max(0, Math.floor(count));
    if (carried === this.carriedCount) return;
    this.carriedCount = carried;
    this.sync();
  }

  /** Collects every coin Marli's body touches. Null while she rides. */
  update(body: Rect | null) {
    if (!body) return;
    for (const coin of this.coins.filter((entry) =>
      touches(body, entry.hitbox),
    )) {
      this.collect(coin);
    }
  }

  /**
   * Sof-IA spends up to `amount` tokens, never more than Marli has, and the
   * spend shows at `at`. Returns how many she spent. The test shortcut
   * reaches a costly terminal without tokens, so it may spend none.
   */
  spend(amount: number, at: { x: number; y: number }): number {
    const taken = Math.min(amount, this.balance);
    if (taken <= 0) return 0;
    this.spentCount += taken;
    this.popup(at, AI_TOKEN.POPUP.spend(taken), AI_TOKEN.POPUP.SPEND_COLOR);
    this.sync();
    return taken;
  }

  /** Test only: collects up to `count` coins, in Tiled order. */
  collectForTest(count: number): number {
    const coins = this.coins.slice(0, Math.max(0, count));
    for (const coin of coins) this.collect(coin);
    return coins.length;
  }

  /** Clears the coins and the HUD, so no count from this level shows next. */
  destroy() {
    for (const { sprite } of this.coins) sprite.destroy();
    this.coins = [];
    useGameUIStore.getState().setAiTokens(null);
    EventBus.emit("ai-tokens:changed", null);
  }

  private collect(coin: Coin) {
    // Off the map's list first, so the coin can never count twice.
    this.coins = this.coins.filter((entry) => entry !== coin);
    this.collectedCount += 1;
    AudioManager.playSfx("sfx.token.collect");

    const { sprite } = coin;
    this.scene.tweens.add({
      targets: sprite,
      scaleX: sprite.scaleX * AI_TOKEN.COLLECT_GROWTH,
      scaleY: sprite.scaleY * AI_TOKEN.COLLECT_GROWTH,
      y: sprite.y - AI_TOKEN.COLLECT_RISE,
      alpha: 0,
      duration: AI_TOKEN.COLLECT_MS,
      onComplete: () => sprite.destroy(),
    });
    this.popup(
      { x: coin.spot.x, y: coin.spot.y - sprite.displayHeight },
      AI_TOKEN.POPUP.GAIN,
      AI_TOKEN.POPUP.GAIN_COLOR,
    );

    this.sync();
    this.hooks.onCollect(coin.spot, this.balance);
  }

  /**
   * A line that rises and fades where the tokens changed. Made now, after
   * the scene lit its objects, so the darkness does not dim it.
   */
  private popup(at: { x: number; y: number }, message: string, color: string) {
    const { POPUP } = AI_TOKEN;
    const text = this.scene.add
      .text(at.x, at.y, message, {
        fontFamily: POPUP.FONT_FAMILY,
        fontSize: `${POPUP.FONT_SIZE}px`,
        color,
        stroke: POPUP.STROKE_COLOR,
        strokeThickness: POPUP.STROKE_THICKNESS,
      })
      .setOrigin(0.5, 1)
      .setDepth(POPUP.DEPTH);
    this.scene.tweens.add({
      targets: text,
      y: at.y - POPUP.RISE,
      alpha: 0,
      duration: POPUP.MS,
      ease: "Sine.easeOut",
      onComplete: () => text.destroy(),
    });
  }

  /** The HUD reads the store, and the EventBus event mirrors it. */
  private sync() {
    const state: AiTokensData = { balance: this.balance };
    useGameUIStore.getState().setAiTokens(state);
    EventBus.emit("ai-tokens:changed", state);
    this.hooks.onChange(this.credited, this.balance);
  }
}
