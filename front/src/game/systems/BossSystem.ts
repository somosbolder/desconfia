import * as Phaser from "phaser";

import { EventBus } from "../../shared/events/event-bus";
import type { BossHealthData } from "../../shared/events/game-events";
import { useGameUIStore } from "../../ui/state/game-ui-store";
import { AudioManager } from "../audio";
import { GameEvents } from "../constants/GameEvents";
import { BOSS } from "../objects/BossConfig";
import type { Laser } from "../objects/Laser";
import type { Player } from "../objects/Player";
import { BossProjectiles } from "./BossProjectiles";
import { BossSparks } from "./BossSparks";
import {
  attackDelay,
  type BossAttack,
  BossFight,
  type BossPattern,
  BossRoute,
  bossBox,
  type Point,
  staggerSway,
} from "./boss";
import type { HintTarget } from "./HintKeySystem";
import { boxesOverlap } from "./laser";

/** A switch of the boss and the laser it fires, as the scene found them. */
export interface BossSwitchSpot {
  /** Tiled name. */
  name: string;
  /** Where it stands, the bottom center of its art, in world px. */
  x: number;
  y: number;
  scale: number;
  laser: Laser;
}

export interface BossSetup {
  /** The mission whose start brings the boss. */
  missionId: string;
  /** The floor it fights on. Its portals stay shut while it is engaged. */
  floor: number;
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
  /**
   * Whether a tile of the map's collision layers is at `x`, `y`, in world
   * px. The drills and the orb of its attacks stop there, and their sparks
   * bounce off it.
   */
  isSolid(x: number, y: number): boolean;
  /**
   * Whether a tile of the map's one-way platforms is at `x`, `y`, in world
   * px. The sparks of the drills and the orb land on it.
   */
  isPlatform(x: number, y: number): boolean;
  /** Whether the floor's terminal is on, as when the test API solves it. */
  isFloorSolved(): boolean;
  /** The boss showed up and the fight began. */
  onFightBegun(): void;
  /** The last hit beat the boss, and it is gone. */
  onDefeated(): void;
}

interface SwitchEntry {
  spot: BossSwitchSpot;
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
 * terminal on. Its touch sends Marli back to the respawn point. Every 5 to
 * 9 s along its paths, it stops and plays an attack, the multi attack and
 * the aimed attack in turn, the multi one first. The multi attack's last
 * frame throws a drill each of eight ways. The aimed attack's last frame
 * throws one orb from between its eyes toward Marli. The boss moves on at
 * once. A drill or an orb stops on the map's collision layers and on
 * Marli, whom it sends back like its touch. It breaks into sparks that
 * bounce on the collision layers and land on the one-way platforms. The orb
 * flies twice as fast as a drill. Everything counts the scene's frame time,
 * so it stops while the game is paused.
 */
export class BossSystem {
  private readonly fight: BossFight;
  private readonly route: BossRoute;
  private readonly sprite: Phaser.GameObjects.Sprite;
  private readonly switches: SwitchEntry[];
  private readonly projectiles: BossProjectiles;
  /** Keys of its flapping loop, of its two attacks and of its hit. */
  private readonly flapAnim: string;
  private readonly multiAnim: string;
  private readonly aimAnim: string;
  private readonly hitAnim: string;
  /** Whether Maria's talk already brought it. */
  private summoned = false;
  /** Game time left of the shot's laser, in ms. */
  private shotLeftMs = 0;
  /** Game time left of the red blink, in ms. */
  private blinkLeftMs = 0;
  /** Game time left of the stop after a hit, in ms. */
  private staggerLeftMs = 0;
  /** Where the last hit stopped it, on its path, in world px. */
  private staggerAt: Point = { x: 0, y: 0 };
  /** Game time it still moves before its next attack, in ms. */
  private attackLeftMs = 0;
  /** The attack it stands still for, playing its animation, or null. */
  private casting: BossAttack | null = null;
  /** The attack its next stop plays. */
  private nextAttack: BossAttack = "multi";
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
      .sprite(start.x, start.y, BOSS.SHEET.key, 0)
      .setScale(BOSS.SCALE)
      .setDepth(BOSS.DEPTH)
      .setVisible(false);
    const { MULTI_ATTACK, AIM_ATTACK, PROJECTILE, ORB } = BOSS;
    this.flapAnim = this.ensureAnim(BOSS.SHEET.key, -1, BOSS.FRAME_RATE);
    this.multiAnim = this.ensureAnim(
      MULTI_ATTACK.SHEET.key,
      0,
      MULTI_ATTACK.FRAME_RATE,
    );
    this.aimAnim = this.ensureAnim(
      AIM_ATTACK.SHEET.key,
      0,
      AIM_ATTACK.FRAME_RATE,
    );
    const { HIT } = BOSS;
    this.hitAnim = this.ensureAnim(HIT.SHEET.key, HIT.PLAYS - 1, undefined, {
      duration: HIT.STAGGER_MS / HIT.PLAYS,
    });
    this.sprite.play(this.flapAnim);
    this.sprite.on(
      Phaser.Animations.Events.ANIMATION_UPDATE,
      this.onFrame,
      this,
    );
    const terrain = {
      isSolid: (x: number, y: number) => hooks.isSolid(x, y),
      isPlatform: (x: number, y: number) => hooks.isPlatform(x, y),
    };
    this.projectiles = new BossProjectiles(
      scene,
      {
        isSolid: (x, y) => hooks.isSolid(x, y),
        playerBody: () => player.body as Phaser.Physics.Arcade.Body,
        onPlayerHit: () => hooks.sendPlayerBack(setup.respawn),
      },
      mapScale,
      {
        drill: new BossSparks(scene, terrain, mapScale, PROJECTILE.SPARK_TINTS),
        orb: new BossSparks(scene, terrain, mapScale, ORB.SPARK_TINTS),
      },
    );
    this.switches = setup.switches.map((spot) => this.drawSwitch(spot));
    for (const { laser } of setup.switches) laser.holdOff();
    this.refreshSwitches();
    scene.events.on(GameEvents.MISSION_ACCEPTED, this.onMissionAccepted, this);
  }

  /** Origin at the base, so the Tiled point is where the switch stands. */
  private drawSwitch(spot: BossSwitchSpot): SwitchEntry {
    const { SWITCH } = BOSS;
    const sprite = this.scene.add
      .sprite(spot.x, spot.y, SWITCH.SHEET.key, SWITCH.SPENT_FRAME)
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
    return { spot, sprite, arrow };
  }

  /** The floor it fights on. */
  get floor(): number {
    return this.setup.floor;
  }

  /**
   * Whether it was brought and is not beaten yet, from Sof-IA leaving until
   * it is gone or stands down.
   */
  get engaged(): boolean {
    return !this.destroyed && this.summoned && this.fight.state !== "over";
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
    this.attackLeftMs = attackDelay();
    this.refreshSwitches();
    this.syncHealth();
    this.hooks.onFightBegun();
  }

  /** Per frame, with the frame's game time in ms. After the lasers step. */
  update(delta: number) {
    if (this.destroyed) return;
    const fight = this.fight;
    if (fight.state !== "over" && this.hooks.isFloorSolved()) {
      this.standDown();
    }
    if (this.blinkLeftMs > 0) this.stepBlink(delta);

    if (this.staggerLeftMs > 0) this.stepStagger(delta);
    else if (fight.state === "fighting" && !this.casting) this.move(delta);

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
      if (this.shotLeftMs <= 0) this.endShot();
    }

    // Drills and orbs in flight end their way even once the fight is over.
    this.projectiles.update(delta);

    const body = this.player.body as Phaser.Physics.Arcade.Body;
    if (
      fight.state === "fighting" &&
      boxesOverlap(this.box(BOSS.CONTACT_INSET), body)
    ) {
      this.hooks.sendPlayerBack(this.setup.respawn);
    }
  }

  /** Along its paths, until its next attack is due. Then it stops for it. */
  private move(delta: number) {
    this.attackLeftMs -= delta;
    if (this.attackLeftMs <= 0) {
      this.cast();
      return;
    }
    const at = this.route.advance((BOSS.SPEED * this.mapScale * delta) / 1000);
    this.sprite.setPosition(at.x, at.y);
  }

  /**
   * It stands where it is and plays its next attack, then flaps again. The
   * attack after it is the other one. Without the attack's art, its drills
   * or its orb leave at once.
   */
  private cast() {
    const attack = this.nextAttack;
    this.casting = attack;
    this.nextAttack = attack === "multi" ? "aim" : "multi";
    const anim = attack === "multi" ? this.multiAnim : this.aimAnim;
    if (!this.scene.anims.exists(anim)) {
      this.release();
      return;
    }
    this.sprite.play(anim);
    this.sprite.chain(this.flapAnim);
  }

  /**
   * Phaser tells every frame it shows, even when a long frame skips some,
   * so an attack's last frame always throws.
   */
  private onFrame(
    anim: Phaser.Animations.Animation,
    frame: Phaser.Animations.AnimationFrame,
  ) {
    const attacking = anim.key === this.multiAnim || anim.key === this.aimAnim;
    if (attacking && frame.isLast) this.release();
  }

  /**
   * The multi attack's drills leave from the edges of its art, and the aimed
   * attack's orb from between its eyes. It moves on until the next attack.
   * An attack that the end of the fight cut short throws nothing.
   */
  private release() {
    const attack = this.casting;
    if (!attack) return;
    this.casting = null;
    if (this.fight.state !== "fighting") return;
    if (attack === "multi") {
      this.projectiles.throwVolley(this.box(0));
      AudioManager.playSfx(BOSS.PROJECTILE.LAUNCH_SOUND);
    } else {
      this.projectiles.throwOrb(this.launchPoint());
      AudioManager.playSfx(BOSS.ORB.LAUNCH_SOUND);
    }
    this.attackLeftMs = attackDelay();
  }

  /** Between its eyes, where the orb leaves, in world px. */
  private launchPoint() {
    const { LAUNCH } = BOSS.AIM_ATTACK;
    return {
      x: this.sprite.x + LAUNCH.x * BOSS.SCALE,
      y: this.sprite.y + LAUNCH.y * BOSS.SCALE,
    };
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

  /** The lever turns gray and the switch's laser fires. */
  private fire(index: number) {
    if (!this.fight.fire(index)) return;
    const entry = this.switches[index];
    entry.spot.laser.fire(BOSS.LASER_ON_MS);
    AudioManager.playSfx(BOSS.LASER_SOUND);
    this.shotLeftMs = BOSS.LASER_ON_MS;
    entry.sprite.play(this.ensureAnim(BOSS.SWITCH.SHEET.key, 0));
    this.refreshSwitches();
  }

  /** The laser is off: the next switch answers. */
  private endShot() {
    this.fight.endShot();
    this.refreshSwitches();
  }

  private onHit() {
    const { HIT } = BOSS;
    this.blinkLeftMs = BLINK_TOTAL_MS;
    this.sprite.setTint(HIT.TINT);
    this.scene.cameras.main.shake(HIT.SHAKE_MS, HIT.SHAKE_INTENSITY);
    AudioManager.playSfx(HIT.SOUND, HIT.SOUND_VOLUME);
    this.syncHealth();
    this.stagger();
    if (this.fight.beaten) this.defeat();
  }

  /**
   * It stops where the beam caught it and plays its hit sheet, then flaps
   * on. A hit cuts its attack short, and the same attack comes again after
   * a new wait. Its last hit leaves it on the last glitched frame as it
   * fades out.
   */
  private stagger() {
    if (this.casting) {
      this.nextAttack = this.casting;
      this.casting = null;
      this.attackLeftMs = attackDelay();
    }
    this.staggerLeftMs = BOSS.HIT.STAGGER_MS;
    this.staggerAt = this.route.position();
    if (!this.scene.anims.exists(this.hitAnim)) return;
    // Drops the flap an attack cut short had chained.
    this.sprite.chain();
    this.sprite.play(this.hitAnim);
    if (!this.fight.beaten) this.sprite.chain(this.flapAnim);
  }

  /** It sways about where it stopped, and is back there once the stop ends. */
  private stepStagger(delta: number) {
    const { STAGGER_MS, SWAY } = BOSS.HIT;
    this.staggerLeftMs = Math.max(0, this.staggerLeftMs - delta);
    const sway = staggerSway(
      STAGGER_MS - this.staggerLeftMs,
      STAGGER_MS,
      SWAY.PX * BOSS.SCALE,
      SWAY.MS,
    );
    this.sprite.setPosition(this.staggerAt.x + sway, this.staggerAt.y);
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
   * out. Its drills and orbs in flight burst. Once it is gone, the scene
   * turns the terminal on.
   */
  private defeat() {
    this.projectiles.burstAll();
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
   * boss leaves at once, its drills and orbs in flight burst and the
   * switches lock.
   */
  private standDown() {
    this.fight.finish();
    this.blinkLeftMs = 0;
    this.staggerLeftMs = 0;
    this.sprite.setVisible(false);
    this.projectiles.burstAll();
    this.refreshSwitches();
    this.publishHealth(null);
  }

  /**
   * The switch that answers rests on its red lever, under the bobbing
   * arrow. The one firing plays to the gray lever, and the others rest on
   * it.
   */
  private refreshSwitches() {
    const { READY_FRAME, SPENT_FRAME } = BOSS.SWITCH;
    const { unlocked, shot } = this.fight;
    this.switches.forEach((entry, index) => {
      if (index !== shot?.switch) {
        entry.sprite.stop();
        entry.sprite.setFrame(index === unlocked ? READY_FRAME : SPENT_FRAME);
      }
      const arrow = entry.arrow;
      const show = index === unlocked;
      if (!arrow || arrow.visible === show) return;
      arrow.setVisible(show);
      if (show) arrow.play(this.ensureAnim(BOSS.SWITCH.ARROW_SHEET, -1));
      else arrow.stop();
    });
  }

  /**
   * Same keys and timing as the floor switches, so either may make them.
   * The boss's own sheets pass their frame rate.
   */
  private ensureAnim(
    sheet: string,
    repeat: number,
    frameRate: number = BOSS.SWITCH.FRAME_RATE,
    /** One play's length instead of the frame rate, whatever its frames. */
    timing?: { duration: number },
  ): string {
    const key = `${sheet}_anim`;
    const { anims, textures } = this.scene;
    if (!anims.exists(key) && textures.exists(sheet)) {
      anims.create({
        key,
        frames: anims.generateFrameNumbers(sheet),
        ...(timing ?? { frameRate }),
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
    this.projectiles.destroy();
    for (const { sprite, arrow } of this.switches) {
      sprite.destroy();
      arrow?.destroy();
    }
    this.publishHealth(null);
  }
}
