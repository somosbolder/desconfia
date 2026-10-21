import type * as Phaser from "phaser";

const IRIS_DEPTH = 10000;
const IRIS_COLOR = 0x000000;

/**
 * Black screen with a circular hole centred on a target, usually the player.
 * `close` shrinks the hole until the screen is black. `open` grows it until
 * the screen is clear, then removes itself.
 *
 * The black area is a stroke wide enough to cover the whole view, drawn
 * around the hole. That keeps it free of masks, which Phaser 4 reworked.
 */
export class IrisTransition {
  private scene: Phaser.Scene;
  private target: { x: number; y: number };
  private graphics: Phaser.GameObjects.Graphics;

  constructor(scene: Phaser.Scene, target: { x: number; y: number }) {
    this.scene = scene;
    this.target = target;
    this.graphics = scene.add.graphics().setDepth(IRIS_DEPTH);
  }

  close(duration: number, onComplete: () => void) {
    this.run(1, 0, duration, onComplete);
  }

  open(duration: number, onComplete?: () => void) {
    this.run(0, 1, duration, () => {
      this.graphics.destroy();
      onComplete?.();
    });
  }

  private run(
    from: number,
    to: number,
    duration: number,
    onComplete: () => void,
  ) {
    const state = { progress: from };
    this.draw(from);
    this.scene.tweens.add({
      targets: state,
      progress: to,
      duration,
      ease: "Sine.easeInOut",
      onUpdate: () => this.draw(state.progress),
      onComplete,
    });
  }

  /** `progress` is 0 for a black screen and 1 for a clear one. */
  private draw(progress: number) {
    const cam = this.scene.cameras.main;
    // The view diagonal, in world px. At full progress the hole is this wide,
    // which clears the view while the camera keeps the target near its centre.
    const reach = Math.hypot(cam.displayWidth, cam.displayHeight);
    const radius = reach * progress;
    const thickness = reach * 2;

    this.graphics.clear();
    this.graphics.lineStyle(thickness, IRIS_COLOR, 1);
    this.graphics.strokeCircle(
      this.target.x,
      this.target.y,
      radius + thickness / 2,
    );
  }
}
