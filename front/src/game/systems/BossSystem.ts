import type * as Phaser from "phaser";

import { EventBus } from "../../shared/events/event-bus";
import type { BossHealthData } from "../../shared/events/game-events";
import { useGameUIStore } from "../../ui/state/game-ui-store";
import { AudioManager } from "../audio";
import { GameEvents } from "../constants/GameEvents";
import { BOSS } from "../objects/BossConfig";
import type { Laser } from "../objects/Laser";
import type { Player } from "../objects/Player";
import { BossFight, type BossPattern, BossRoute, bossBox } from "./boss";
import { switchColor, switchSheet } from "./floorPuzzle";
import type { HintTarget } from "./HintKeySystem";
import { boxesOverlap } from "./laser";

/** A switch of the boss and the laser it fires, as the scene found them. */
export interface BossSwitchSpot {
  /** Tiled name. */
  name: string;
  /** Where it stands, the bottom center of its art, in world px. */
  x: number;
  y: number;
  /** Its Tiled `texture`, such as "switch_blue". */
  texture: string;
  scale: number;
  laser: Laser;
}

export interface BossSetup {
  /** The mission whose start brings the boss. */
  missionId: string;
  /** Its paths, in world px. */
  patterns: readonly BossPattern[];
  /** In the order they answer, the first one first. */
  switches: readonly BossSwitchSpot[];
  /** Where its touch sends Marli, in world px. */
  respawn: { x: number; y: number };
}

/** What the scene does for the boss. */
export interface BossSystemHooks {
  /** Sof-IA leaves the floor to the boss. `done` runs once she is gone. */
  dismissGuide(done: () => void): void;
  /**
   * Sends Marli back to `spot`, as a laser hit does. Nothing happens while
   * she cannot be hit.
   */
  sendPlayerBack(spot: { x: number; y: number }): void;
  /** Whether the floor's terminal is on, as when the test API solves it. */
  isFloorSolved(): boolean;
  /** The last hit beat the boss, and it is gone. */
  onDefeated(): void;
}

interface SwitchEntry {
  spot: BossSwitchSpot;
  sheet: string;
  sprite: Phaser.GameObjects.Sprite;
  /** Bobs over the switch while it answers E. */
  arrow: Phaser.GameObjects.Sprite | null;
}

/** How long a hit blinks the boss red, in ms. */
const BLINK_TOTAL_MS = BOSS.HIT.BLINKS * 2 * BOSS.HIT.BLINK_MS;

/**
 * The boss of a floor. Its switches and lasers are there from the start,
 * the lasers off. Once Maria hands the floor's mission out, she
 * disappears and the boss shows up where its paths start. It then runs
 * every path once per turn, in a new order each turn. One switch answers E
 * at a time: it fires its laser for a moment, and the next switch answers
 * once the laser is off. A beam that crosses the boss hits it once per shot
 * and blinks it red. The last hit beats it, and the scene turns the floor's
 * terminal on. Its touch sends Marli back to the respawn point. Everything
 * counts the scene's frame time, so it stops while the game is paused.
 */
export class BossSystem {
  private readonly fight: BossFight;
  private readonly route: BossRoute;
  private readonly sprite: Phaser.GameObjects.Image;
  private readonly switches: SwitchEntry[];
  /** Whether Maria's talk already brought it. */
  private summoned = false;
  /** Game time left of the shot's laser, in ms. */
  private shotLeftMs = 0;
  /** Game time left of the red blink, in ms. */
  private blinkLeftMs = 0;
  private destroyed = false;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly player: Player,
    private readonly setup: BossSetup,
    private readonly hooks: BossSystemHooks,
    private readonly mapScale: number,
  ) {
    this.fight = new BossFight(setup.switches.length, BOSS.HEALTH);
    this.route = new BossRoute(setup.patterns);
    const start = this.route.position();
    this.sprite = scene.add
      .image(start.x, start.y, BOSS.TEXTURE.key)
      .setScale(BOSS.SCALE)
      .setDepth(BOSS.DEPTH)
      .setVisible(false);
    this.switches = setup.switches.map((spot) => this.drawSwitch(spot));
    for (const { laser } of setup.switches) laser.holdOff();
    this.refreshSwitches();
    scene.events.on(GameEvents.MISSION_ACCEPTED, this.onMissionAccepted, this);
  }

  /** Origin at the base, so the Tiled point is where the switch stands. */
  private drawSwitch(spot: BossSwitchSpot): SwitchEntry {
    const { SWITCH } = BOSS;
    const sheet = switchSheet(switchColor(spot.texture), true);
    const sprite = this.scene.add
      .sprite(spot.x, spot.y, sheet, 0)
      .setOrigin(0.5, 1)
      .setScale(spot.scale)
      .setDepth(SWITCH.DEPTH);
    const arrow = this.scene.textures.exists(SWITCH.ARROW_SHEET)
      ? this.scene.add
          .sprite(
            spot.x,
            spot.y - sprite.displayHeight - SWITCH.ARROW_GAP * spot.scale,
            SWITCH.ARROW_SHEET,
            0,
          )
          .setOrigin(0.5, 1)
          .setScale(spot.scale)
          .setDepth(SWITCH.ARROW_DEPTH)
          .setVisible(false)
      : null;
    return { spot, sheet, sprite, arrow };
  }

  /** Maria handed the floor's mission out, unless the floor is done already. */
  private onMissionAccepted(missionId: string) {
    if (missionId !== this.setup.missionId || this.summoned) return;
    if (this.fight.state !== "waiting" || this.hooks.isFloorSolved()) return;
    this.summoned = true;
    this.hooks.dismissGuide(() => this.appear());
  }

  /** It fades in and grows where its paths start, then the fight begins. */
  private appear() {
    if (this.destroyed || this.fight.state !== "waiting") return;
    const { APPEAR } = BOSS;
    this.sprite
      .setVisible(true)
      .setAlpha(0)
      .setScale(BOSS.SCALE * APPEAR.FROM_SCALE);
    this.scene.tweens.add({
      targets: this.sprite,
      alpha: 1,
      scale: BOSS.SCALE,
      duration: APPEAR.MS,
      ease: "Back.easeOut",
      onComplete: () => this.begin(),
    });
  }

  private begin() {
    if (this.destroyed || !this.fight.begin()) return;
    this.refreshSwitches();
    this.syncHealth();
  }

  /** Per frame, with the frame's game time in ms. After the lasers step. */
  update(delta: number) {
    if (this.destroyed) return;
    const fight = this.fight;
    if (fight.state !== "over" && this.hooks.isFloorSolved()) {
      this.standDown();
    }
    if (this.blinkLeftMs > 0) this.stepBlink(delta);

    if (fight.state === "fighting") {
      const at = this.route.advance(
        (BOSS.SPEED * this.mapScale * delta) / 1000,
      );
      this.sprite.setPosition(at.x, at.y);
    }

    const shot = fight.shot;
    if (shot) {
      const { laser } = this.switches[shot.switch].spot;
      if (
        laser.phase === "on" &&
        boxesOverlap(laser.beam, this.box(0)) &&
        fight.hit()
      ) {
        this.onHit();
      }
      this.shotLeftMs -= delta;
      if (this.shotLeftMs <= 0) this.endShot(shot.switch);
    }

    const body = this.player.body as Phaser.Physics.Arcade.Body;
    if (
      fight.state === "fighting" &&
      boxesOverlap(this.box(BOSS.CONTACT_INSET), body)
    ) {
      this.hooks.sendPlayerBack(this.setup.respawn);
    }
  }

  /** The boss's art less `inset` of its size on each side, in world px. */
  private box(inset: number) {
    const { sprite } = this;
    return bossBox(
      sprite.x,
      sprite.y,
      sprite.displayWidth,
      sprite.displayHeight,
      inset,
    );
  }

  /**
   * The switch that answers E within reach of the player's feet, or null.
   * Only the unlocked one answers.
   */
  findInteraction(x: number, footY: number): (() => void) | null {
    const index = this.fight.unlocked;
    if (index === null) return null;
    const { sprite } = this.switches[index];
    const distance = Math.hypot(sprite.x - x, sprite.y - footY);
    return distance < BOSS.SWITCH.RANGE ? () => this.fire(index) : null;
  }

  /** The E hint over the switch that answers. */
  hintTargets(): HintTarget[] {
    const fight = this.fight;
    return this.switches.map(({ sprite }, index) => ({
      x: sprite.x,
      y: sprite.y,
      interactionY: sprite.y,
      get displayHeight() {
        return sprite.displayHeight;
      },
      get hintY() {
        return sprite.y - sprite.displayHeight;
      },
      get active() {
        return fight.unlocked === index;
      },
      interactionDistance: BOSS.SWITCH.RANGE,
    }));
  }

  /** The switch turns green and its laser fires. */
  private fire(index: number) {
    if (!this.fight.fire(index)) return;
    const entry = this.switches[index];
    entry.spot.laser.fire(BOSS.LASER_ON_MS);
    this.shotLeftMs = BOSS.LASER_ON_MS;
    entry.sprite.play(this.ensureAnim(entry.sheet, 0));
    this.refreshSwitches();
  }

  /** The laser is off: its switch turns back, and the next one answers. */
  private endShot(index: number) {
    this.fight.endShot();
    const { sprite } = this.switches[index];
    sprite.stop();
    sprite.setFrame(0);
    this.refreshSwitches();
  }

  private onHit() {
    const { HIT } = BOSS;
    this.blinkLeftMs = BLINK_TOTAL_MS;
    this.sprite.setTint(HIT.TINT);
    this.scene.cameras.main.shake(HIT.SHAKE_MS, HIT.SHAKE_INTENSITY);
    AudioManager.playSfx(HIT.SOUND, HIT.SOUND_VOLUME);
    this.syncHealth();
    if (this.fight.beaten) this.defeat();
  }

  /** Red, then its own colors, `BOSS.HIT.BLINKS` times. */
  private stepBlink(delta: number) {
    const { BLINK_MS, TINT } = BOSS.HIT;
    this.blinkLeftMs = Math.max(0, this.blinkLeftMs - delta);
    const blinked = BLINK_TOTAL_MS - this.blinkLeftMs;
    const red =
      this.blinkLeftMs > 0 && Math.floor(blinked / BLINK_MS) % 2 === 0;
    if (red) this.sprite.setTint(TINT);
    else this.sprite.clearTint();
  }

  /**
   * It stops where the last beam caught it, blinks, then grows and fades
   * out. Once it is gone, the scene turns the terminal on.
   */
  private defeat() {
    this.refreshSwitches();
    const { DEFEAT } = BOSS;
    this.scene.cameras.main.shake(DEFEAT.SHAKE_MS, DEFEAT.SHAKE_INTENSITY);
    AudioManager.playSfx(DEFEAT.SOUND);
    this.scene.tweens.add({
      targets: this.sprite,
      delay: BLINK_TOTAL_MS,
      alpha: 0,
      scale: BOSS.SCALE * DEFEAT.TO_SCALE,
      duration: DEFEAT.MS,
      ease: "Quad.easeIn",
      onComplete: () => {
        if (this.destroyed) return;
        this.sprite.setVisible(false);
        this.publishHealth(null);
        this.hooks.onDefeated();
      },
    });
  }

  /**
   * The terminal turned on without the fight, as through the test API: the
   * boss leaves at once and the switches lock.
   */
  private standDown() {
    this.fight.finish();
    this.blinkLeftMs = 0;
    this.sprite.setVisible(false);
    this.refreshSwitches();
    this.publishHealth(null);
  }

  /**
   * The switch that answers and the one firing keep their colors. The others
   * are drawn dark. The arrow bobs over the one that answers.
   */
  private refreshSwitches() {
    const { unlocked, shot } = this.fight;
    this.switches.forEach((entry, index) => {
      if (index === unlocked || index === shot?.switch) {
        entry.sprite.clearTint();
      } else {
        entry.sprite.setTint(BOSS.SWITCH.LOCKED_TINT);
      }
      const arrow = entry.arrow;
      const show = index === unlocked;
      if (!arrow || arrow.visible === show) return;
      arrow.setVisible(show);
      if (show) arrow.play(this.ensureAnim(BOSS.SWITCH.ARROW_SHEET, -1));
      else arrow.stop();
    });
  }

  /** Same keys and timing as the floor switches, so either may make them. */
  private ensureAnim(sheet: string, repeat: number): string {
    const key = `${sheet}_anim`;
    const { anims, textures } = this.scene;
    if (!anims.exists(key) && textures.exists(sheet)) {
      anims.create({
        key,
        frames: anims.generateFrameNumbers(sheet),
        frameRate: BOSS.SWITCH.FRAME_RATE,
        repeat,
      });
    }
    return key;
  }

  private syncHealth() {
    this.publishHealth({
      remaining: this.fight.health,
      total: this.fight.maxHealth,
    });
  }

  /** The HUD reads the store, and the EventBus event mirrors it. */
  private publishHealth(health: BossHealthData | null) {
    useGameUIStore.getState().setBossHealth(health);
    EventBus.emit("boss:health-changed", health);
  }

  destroy() {
    this.destroyed = true;
    this.scene.events.off(
      GameEvents.MISSION_ACCEPTED,
      this.onMissionAccepted,
      this,
    );
    this.sprite.destroy();
    for (const { sprite, arrow } of this.switches) {
      sprite.destroy();
      arrow?.destroy();
    }
    this.publishHealth(null);
  }
}
