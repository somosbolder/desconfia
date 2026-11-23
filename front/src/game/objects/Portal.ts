import * as Phaser from "phaser";
import { GameEvents } from "../constants/GameEvents";
import { Actions } from "../constants/KeyBindings";
import { resolveFollowOffsetY } from "../utils/CameraFraming";
import { Elevator } from "./Elevator";
import { ELEVATOR } from "./ElevatorConfig";
import { InteractionComponent } from "./InteractionComponent";
import type { Player } from "./Player";
import { PLAYER_ANIMS } from "./PlayerConfig";

/** Keeps a portal shut and says why when the player tries it. */
export interface PortalLock {
  /** Whether the elevator can run, which lights it green. */
  isPowered(from: Portal): boolean;
  isLocked(from: Portal): boolean;
  onBlocked(from: Portal): void;
}

/** Resolves when the tween ends. */
function tween(
  scene: Phaser.Scene,
  config: Phaser.Types.Tweens.TweenBuilderConfig,
): Promise<void> {
  return new Promise((resolve) => {
    scene.tweens.add({ ...config, onComplete: () => resolve() });
  });
}

function wait(scene: Phaser.Scene, ms: number): Promise<void> {
  return new Promise((resolve) => {
    scene.time.delayedCall(ms, () => resolve());
  });
}

/** Centers the camera on (x, y) over `ms`. Resolves when it gets there. */
function pan(
  camera: Phaser.Cameras.Scene2D.Camera,
  x: number,
  y: number,
  ms: number,
): Promise<void> {
  return new Promise((resolve) => {
    camera.once(Phaser.Cameras.Scene2D.Events.PAN_COMPLETE, () => resolve());
    camera.pan(x, y, ms, "Sine.easeInOut");
  });
}

/**
 * An elevator to the paired portal, on another floor. Up or E within reach
 * opens its doors: Marli walks in, the camera travels to the other elevator
 * and she walks out of it.
 */
export class Portal extends Phaser.GameObjects.Zone {
  interaction: InteractionComponent;
  public pairID: string | number;
  public targetPortal: Portal | null = null;
  /** Floor the portal stands on, from its Tiled `floor` property. */
  public floor: number | undefined;
  /** True while a ride uses the elevator, until its doors shut again. */
  public busy = false;
  private readonly elevator: Elevator;
  private lock: PortalLock | null = null;
  private playerRef: Player | null = null;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    width: number,
    height: number,
    pairID: string | number,
    floorY: number,
    scale: number,
  ) {
    super(scene, x, y, width, height);
    this.pairID = pairID;
    this.elevator = new Elevator(scene, x, floorY, scale);

    scene.add.existing(this);
    scene.physics.add.existing(this, true); // static body

    this.interaction = new InteractionComponent(scene, this, {
      dialogText: "Entrar",
      dialogueLines: [],
      onInteract: () => this.handleInteract(),
      interactionDistance: 130,
      actionKey: [Actions.MOVE_UP, Actions.INTERACT],
    });

    this.scene.events.on(Phaser.Scenes.Events.UPDATE, this.update, this);
    this.once(Phaser.GameObjects.Events.DESTROY, () => {
      this.scene.events.off(Phaser.Scenes.Events.UPDATE, this.update, this);
      this.elevator.destroy();
    });
  }

  /** World y of the floor the portal's elevator stands on. */
  get elevatorFloorY(): number {
    return this.elevator.floorY;
  }

  /** World y of the top of the portal's elevator. */
  get elevatorTop(): number {
    return this.elevator.top;
  }

  setPlayerTracking(player: Player) {
    this.playerRef = player;
    this.interaction.setPlayerTracking(player);
  }

  setLock(lock: PortalLock) {
    this.lock = lock;
  }

  private handleInteract() {
    const target = this.targetPortal;
    const p = this.playerRef;
    if (!target || !p || this.busy || target.busy) return;

    const body = p.body as Phaser.Physics.Arcade.Body | null;
    if (!body?.blocked.down) return;
    // E grabs or picks up first, so it only counts for those. The portal's
    // own up key still works with an item lying nearby.
    if (p.keys.e.isDown) {
      if (!p.isCarrying && p.getNearbyCarryableItem()) return;
      if (!p.isCarrying && p.getNearbyDraggableItem()) return;
    }
    if (p.isInDialogue) return;
    if (this.lock?.isLocked(this)) {
      this.lock.onBlocked(this);
      return;
    }
    // The ride has no poses for an item in Marli's hands.
    if (p.isGrabbing || p.isCarrying) return;

    void this.ride(target, p, body);
  }

  /**
   * Takes Marli to the paired portal. The doors open, she walks into the
   * cabin and turns around, and the doors close over her. The camera travels
   * to the other elevator, which opens for her to walk out. She moves again
   * while its doors close behind her.
   */
  private async ride(
    target: Portal,
    p: Player,
    body: Phaser.Physics.Arcade.Body,
  ) {
    const scene = this.scene;
    const camera = scene.cameras.main;
    const from = this.elevator;
    const to = target.elevator;
    const depth = p.depth;
    const { scaleX, scaleY } = p;
    const heightAboveFloor = p.y - from.floorY;
    const followOffsetX = camera.followOffset.x;

    this.busy = true;
    target.busy = true;
    p.isInDialogue = true;
    p.isRiding = true;
    p.setVelocity(0, 0);
    body.enable = false;

    await Promise.all([from.open(), this.stepTo(p, from.x)]);

    // Between the cabin and the doors, she walks in and shrinks a little.
    p.setDepth(ELEVATOR.DEPTH.RIDER).setFlipX(false);
    p.playAnim(PLAYER_ANIMS.BACK.key);
    await tween(scene, {
      targets: p,
      scaleX: scaleX - ELEVATOR.RIDER_SCALE_DELTA,
      scaleY: scaleY - ELEVATOR.RIDER_SCALE_DELTA,
      duration: ELEVATOR.WALK_IN_MS,
      ease: "Sine.easeOut",
    });
    p.playAnim(PLAYER_ANIMS.IDLE_SOUTH.key);
    await wait(scene, ELEVATOR.TURN_MS);
    await from.close();

    // Hidden behind shut doors, she moves to the other cabin while the
    // camera travels there.
    camera.stopFollow();
    const y = to.floorY + heightAboveFloor;
    body.reset(to.x, y);
    scene.events.emit(GameEvents.PORTAL_ENTERED, this, target);
    await pan(
      camera,
      to.x - followOffsetX,
      y - resolveFollowOffsetY(camera, p),
      ELEVATOR.RIDE_MS,
    );

    await to.open();
    p.playAnim(PLAYER_ANIMS.FRONT.key);
    await tween(scene, {
      targets: p,
      scaleX,
      scaleY,
      duration: ELEVATOR.WALK_OUT_MS,
      ease: "Sine.easeIn",
    });

    // The display list sorts in place and keeps ties in list order. The ride
    // depth moved her behind the NPCs that share her depth, so she goes back
    // to the top of the list to draw over them again.
    p.setDepth(depth);
    scene.children.bringToTop(p);
    p.playAnim(PLAYER_ANIMS.IDLE_SOUTH.key);
    p.setPortalExitIdleAnim(PLAYER_ANIMS.IDLE_SOUTH.key);
    body.reset(p.x, p.y);
    body.enable = true;
    camera.startFollow(
      p,
      true,
      camera.lerp.x,
      camera.lerp.y,
      followOffsetX,
      resolveFollowOffsetY(camera, p),
    );
    p.isRiding = false;
    p.isInDialogue = false;
    this.busy = false;
    scene.events.emit(GameEvents.PORTAL_EXITED, target);

    await to.close();
    target.busy = false;
  }

  /** Marli walks sideways to `x`, then stands there. */
  private async stepTo(p: Player, x: number): Promise<void> {
    const distance = x - p.x;
    if (Math.abs(distance) >= 1) {
      p.setFlipX(distance < 0);
      p.playAnim(PLAYER_ANIMS.WALK.key);
      await tween(this.scene, {
        targets: p,
        x,
        duration: (Math.abs(distance) / ELEVATOR.STEP_SPEED) * 1000,
      });
    }
    p.playAnim(PLAYER_ANIMS.IDLE.key);
  }

  update() {
    this.elevator.setLit(this.lock?.isPowered(this) ?? true);
    this.interaction.update();
  }
}
