import type { ContextBlockData } from "../data/ContextBlockContent";
import {
  BACKPACK_LOAD,
  PLAYER_MOVEMENT,
  PLAYER_PHYSICS,
} from "../objects/PlayerConfig";

/** How the weight carried changes Marli's walk and jump. */
export interface LoadEffect {
  /** Share of the unloaded walk acceleration. */
  speed: number;
  /** Take-off velocity of her jump, negative as Phaser's Y points down. */
  jumpVelocityY: number;
}

// The body never rises faster than its top vertical speed, so the full jump
// takes off at that cap, not at the jump velocity.
const FULL_JUMP_SPEED = Math.min(
  Math.abs(PLAYER_MOVEMENT.JUMP_VELOCITY_Y),
  PLAYER_PHYSICS.MAX_VELOCITY.Y,
);

export function loadEffect(weight: number): LoadEffect {
  const table = BACKPACK_LOAD.BY_WEIGHT;
  const entry = table[Math.min(Math.max(weight, 0), table.length - 1)];
  // The jump's height grows with the square of its take-off speed.
  return {
    speed: entry.speed,
    jumpVelocityY: -FULL_JUMP_SPEED * Math.sqrt(entry.jumpHeight),
  };
}

/** How many spots beside Marli a dropped block tries on each side. */
const DROP_SPOTS_PER_SIDE = 3;

/**
 * Where a dropped block rests along the floor. It takes Marli's spot when
 * free, or else the nearest free spot beside her, the side she faces first.
 * A side ends at the first spot the block cannot rest on, like a wall or a
 * gap, so the block stays within her reach. With no free spot, it takes
 * hers.
 */
export function dropSpot(
  x: number,
  facing: -1 | 1,
  spacing: number,
  isTaken: (x: number) => boolean,
  canRest: (x: number) => boolean,
): number {
  if (!isTaken(x)) return x;
  const open = new Set([facing, -facing]);
  for (let step = 1; step <= DROP_SPOTS_PER_SIDE; step++) {
    for (const side of [facing, -facing]) {
      if (!open.has(side)) continue;
      const spot = x + side * step * spacing;
      if (!canRest(spot)) open.delete(side);
      else if (!isTaken(spot)) return spot;
    }
  }
  return x;
}

/** The blocks Marli carries, in the order she collected them. */
export class ContextBackpack {
  private carried: ContextBlockData[] = [];

  get blocks(): readonly ContextBlockData[] {
    return this.carried;
  }

  get weight(): number {
    return this.carried.reduce((sum, block) => sum + block.weight, 0);
  }

  has(id: string): boolean {
    return this.carried.some((block) => block.id === id);
  }

  add(block: ContextBlockData) {
    if (!this.has(block.id)) this.carried.push(block);
  }

  /** Takes the block out. Returns it, or null when it was not carried. */
  remove(id: string): ContextBlockData | null {
    const block = this.carried.find((b) => b.id === id) ?? null;
    if (block) this.carried = this.carried.filter((b) => b !== block);
    return block;
  }

  /** Takes every block out. */
  clear() {
    this.carried = [];
  }
}
