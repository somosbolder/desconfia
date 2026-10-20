import type { Scene } from "phaser";
import type { GamePersistence } from "@/lib/persistence/gamePersistence";
import type { BadgeConfig } from "../types/BadgeTypes";
import { BadgeSystem } from "./BadgeSystem";

jest.mock("posthog-js", () => ({ capture: jest.fn() }));

const BADGE: BadgeConfig = {
  id: "first",
  name: "First",
  description: "",
  stat_required: "level_completed:level_01",
  condition: ">=",
  goal_value: 1,
  icon_key: "first",
};

type Listener = (...args: unknown[]) => void;

/** Registry events with the context argument of Phaser's emitter. */
class RegistryEvents {
  private listeners: { event: string; fn: Listener; context: unknown }[] = [];
  on(event: string, fn: Listener, context?: unknown) {
    this.listeners.push({ event, fn, context });
  }
  off(event: string, fn: Listener, context?: unknown) {
    this.listeners = this.listeners.filter(
      (l) => !(l.event === event && l.fn === fn && l.context === context),
    );
  }
  emit(event: string, ...args: unknown[]) {
    for (const l of this.listeners) {
      if (l.event === event) l.fn.apply(l.context, args);
    }
  }
}

function setup(unlockedIds: string[] = []) {
  const registryEvents = new RegistryEvents();
  const scene = {
    registry: { events: registryEvents, get: () => undefined },
    events: { emit: jest.fn() },
  } as unknown as Scene;
  const persistence = {
    getBadgeCatalog: async () => [BADGE],
    getUnlockedBadgeIds: async () => unlockedIds,
    unlockBadge: jest.fn(async () => {}),
    sendBadgeEarnedEvent: jest.fn(async () => {}),
  } as unknown as GamePersistence;
  return {
    registryEvents,
    persistence,
    system: new BadgeSystem(scene, persistence),
  };
}

describe("BadgeSystem", () => {
  it.each([
    "setdata",
    "changedata",
  ])("unlocks a badge when the registry sends %s for its stat", async (event) => {
    const { registryEvents, persistence, system } = setup();
    await system.initialize();

    registryEvents.emit(event, {}, BADGE.stat_required, 1);

    expect(system.getUnlockedBadgeIds()).toEqual(["first"]);
    expect(persistence.unlockBadge).toHaveBeenCalledWith("first");
  });

  it("does not unlock a badge the player already has", async () => {
    const { registryEvents, persistence, system } = setup(["first"]);
    await system.initialize();

    registryEvents.emit("setdata", {}, BADGE.stat_required, 1);

    expect(persistence.unlockBadge).not.toHaveBeenCalled();
  });

  it("stops listening once destroyed", async () => {
    const { registryEvents, persistence, system } = setup();
    await system.initialize();
    system.destroy();

    registryEvents.emit("setdata", {}, BADGE.stat_required, 1);

    expect(persistence.unlockBadge).not.toHaveBeenCalled();
  });
});
