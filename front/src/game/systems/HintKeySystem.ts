import type * as Phaser from "phaser";

const HINT_TEXTURE = "interactive_hint_key";
const HINT_GAP = 35;
const HINT_DEPTH = 15;
const HINT_SCALE = 0.5;

/** How far above its target's top the hint key reaches, in world px. */
export function hintKeyRise(scene: Phaser.Scene): number {
  const height = scene.textures.getFrame(HINT_TEXTURE)?.height ?? 0;
  return HINT_GAP + (height * HINT_SCALE) / 2;
}

export interface HintTarget {
  x: number;
  y: number;
  interactionY: number;
  displayHeight: number;
  active: boolean;
  interactionDistance: number;
  /** Where the hint key shows, when not over `x`. */
  hintX?: number;
  hintY?: number;
  /** Only answers while the player carries an item, like a chip socket. */
  whileCarrying?: boolean;
  /** Takes E over any other target in reach, like a context block. */
  takesPriority?: boolean;
}

/**
 * The active target closest to the player's feet and within its own reach.
 * A target that takes priority beats any closer one. While carrying, only
 * the targets made for it answer.
 */
export function nearestHintTarget(
  targets: readonly HintTarget[],
  playerX: number,
  playerFootY: number,
  carrying = false,
): HintTarget | null {
  let closest: HintTarget | null = null;
  let minDist = Number.POSITIVE_INFINITY;

  for (const target of targets) {
    if (!target.active) continue;
    if (carrying && !target.whileCarrying) continue;
    const dist = Math.hypot(
      target.x - playerX,
      target.interactionY - playerFootY,
    );
    if (dist >= target.interactionDistance) continue;
    const outranks = target.takesPriority && !closest?.takesPriority;
    const outranked = !target.takesPriority && closest?.takesPriority;
    if (outranks || (!outranked && dist < minDist)) {
      minDist = dist;
      closest = target;
    }
  }
  return closest;
}

export class HintKeySystem {
  private targets: HintTarget[] = [];
  private sprite: Phaser.GameObjects.Sprite | null = null;
  private scene: Phaser.Scene;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  registerItems(targets: HintTarget[]) {
    this.targets = targets;
  }

  update(
    playerX: number,
    playerY: number,
    playerBody?: Phaser.Physics.Arcade.Body | null,
    isPanelOpen = false,
    isGrabbing = false,
    isCarrying = false,
  ) {
    if (isPanelOpen || isGrabbing) {
      this.hide();
      return;
    }

    const playerFootY = playerBody ? playerBody.bottom : playerY;
    const closest = nearestHintTarget(
      this.targets,
      playerX,
      playerFootY,
      isCarrying,
    );

    if (closest) {
      const hintWorldY = closest.hintY ?? closest.y - closest.displayHeight;
      this.show(closest.hintX ?? closest.x, hintWorldY);
    } else {
      this.hide();
    }
  }

  private show(worldX: number, worldY: number) {
    if (!this.sprite) {
      this.sprite = this.scene.add
        .sprite(0, 0, HINT_TEXTURE)
        .setDepth(HINT_DEPTH)
        .setScale(HINT_SCALE);
    }
    this.sprite.setPosition(worldX, worldY - HINT_GAP).setVisible(true);
  }

  private hide() {
    if (this.sprite) {
      this.sprite.setVisible(false);
    }
  }

  destroy() {
    if (this.sprite) {
      this.sprite.destroy();
      this.sprite = null;
    }
    this.targets = [];
  }
}
