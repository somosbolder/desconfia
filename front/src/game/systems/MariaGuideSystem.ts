import type * as Phaser from "phaser";

import type { DialogueLine } from "../../shared/dialogue/speakerLine";
import { GameEvents } from "../constants/GameEvents";
import { LayoutConfig } from "../constants/LayoutConfig";
import { ELEVATOR } from "../objects/ElevatorConfig";
import type { Npc } from "../objects/Npc";
import type { Portal } from "../objects/Portal";
import { type QuestManager, QuestStatus } from "../objects/QuestManager";
import { TiledUtils } from "../utils/TiledUtils";
import type { FloorPuzzleSystem } from "./FloorPuzzleSystem";
import {
  type GuideStage,
  guideStage,
  type HologramSpot,
  spotFor,
  spotStep,
} from "./mariaGuide";

interface GuideFloor {
  puzzle: FloorPuzzleSystem;
  spots: HologramSpot[];
}

/**
 * What Sof-IA says on a floor while its portal up asks for more AI tokens
 * than the player collected, or undefined when it asks for none.
 */
export type TokenWarning = (floor: number) => DialogueLine[] | undefined;

/**
 * Maria in place of the floor labels. She hands each floor's mission out,
 * gives its clues, and moves between the `HologramSpot` points of the map
 * as the floor goes on: from the puzzle spot to the repair spot once the
 * terminal powers on, then up to the next floor while the player's elevator
 * travels there.
 */
export class MariaGuideSystem {
  private scene: Phaser.Scene;
  private npc: Npc;
  private questManager: QuestManager;
  private floors: GuideFloor[];
  /** Index in `floors` of the floor Maria is on. */
  private current = 0;
  private stage: GuideStage = "intro";
  private spot: HologramSpot | undefined;
  /** Lines at this stage the player has not heard yet. */
  private news = true;
  private introduced = false;
  private tokenWarning: TokenWarning | null = null;
  /** Where she stands beside each elevator that asked for tokens. */
  private besideSpots = new Map<Portal, HologramSpot>();

  constructor(
    scene: Phaser.Scene,
    npc: Npc,
    questManager: QuestManager,
    puzzles: readonly FloorPuzzleSystem[],
    objectLayers: Phaser.Tilemaps.ObjectLayer[],
    mapScale: number = LayoutConfig.GAME.MAP_SCALE,
  ) {
    this.scene = scene;
    this.npc = npc;
    this.questManager = questManager;

    const spots = objectLayers.flatMap((layer) =>
      layer.objects.filter((obj) => obj.type === "HologramSpot"),
    );
    this.floors = [...puzzles]
      .sort((a, b) => a.floor - b.floor)
      .map((puzzle) => ({
        puzzle,
        spots: spots
          .filter((obj) =>
            puzzle.ownsTerminal(
              String(TiledUtils.getProperty(obj, "placeholder_id")),
            ),
          )
          .flatMap((obj) => this.parseSpot(obj, mapScale)),
      }));
    for (const floor of this.floors) this.reportMapGaps(floor);
  }

  private parseSpot(
    obj: Phaser.Types.Tilemaps.TiledObject,
    mapScale: number,
  ): HologramSpot[] {
    const step = spotStep(TiledUtils.getProperty(obj, "step"));
    if (!step) {
      console.warn(
        `[MariaGuideSystem] HologramSpot "${obj.name}" needs step "puzzle" or "repair"`,
      );
      return [];
    }
    const charger = TiledUtils.getProperty(obj, "charger");
    const { x, y } = TiledUtils.scaleCoords(obj, mapScale);
    return [
      {
        name: obj.name,
        x,
        y,
        step,
        ...(typeof charger === "string" && charger !== "" ? { charger } : {}),
      },
    ];
  }

  /** Names a floor where Maria would have nowhere to stand. */
  private reportMapGaps({ puzzle, spots }: GuideFloor) {
    const where = `[MariaGuideSystem] Floor ${puzzle.floor}:`;
    if (!spotFor(spots, "puzzle", null)) {
      console.error(`${where} no HologramSpot with step "puzzle"`);
    }
    if (!spots.some((spot) => spot.step === "repair")) {
      console.error(`${where} no HologramSpot with step "repair"`);
    }
  }

  /**
   * Places Maria on the first floor's puzzle spot and starts listening.
   * She is already there when the level starts, so no animation plays.
   * The test shortcut passes the floor to start on: Maria skips her
   * presentation and waits there instead.
   */
  start(fromFloor?: number) {
    this.npc.setTalkHandler(() => this.talk());
    this.questManager.on("info-collected", this.onInfoCollected, this);
    this.scene.events.on(GameEvents.PORTAL_ENTERED, this.onPortalEntered, this);

    if (fromFloor !== undefined) {
      const index = this.floors.findIndex(
        ({ puzzle }) => puzzle.floor >= fromFloor,
      );
      if (index >= 0) this.current = index;
      this.introduced = true;
      this.news = true;
    }

    const floor = this.floor();
    if (!floor) return;
    this.stage = this.stageOf(floor);
    this.spot = spotFor(floor.spots, this.stage, floor.puzzle.dockedCharger());
    if (this.spot) this.npc.teleportTo(this.spot.x, this.spot.y);
    this.refresh();
  }

  /**
   * Keeps Maria hidden until `appear`, while the level opens, so the
   * player sees her show up.
   */
  hide() {
    this.npc.hide();
  }

  /**
   * Maria shows up on her spot. Once she is there, she hands the mission
   * out on her own, like when she reaches a new floor.
   */
  appear() {
    this.npc.appear();
  }

  /**
   * Maria disappears from her spot, as when a boss takes the floor, and
   * shows up again at the next spot she moves to. `onGone` runs once she
   * is hidden.
   */
  vanish(onGone?: () => void) {
    this.spot = undefined;
    this.npc.vanish(onGone);
  }

  /** Where Sof-IA learns that a floor's portal up asks for tokens. */
  setTokenWarning(warning: TokenWarning) {
    this.tokenWarning = warning;
  }

  /**
   * Sof-IA comes beside an elevator that refused the player for lack of
   * tokens, on the elevator's floor, and calls `onArrive` with where she
   * stands once she can talk. That floor becomes hers, so a ride up takes
   * her along. Returns false when the floor has no spot to copy, so the
   * caller speaks from the elevator. While she moves, it returns true and
   * does nothing, which swallows repeated presses.
   */
  comeToPortal(
    portal: Portal,
    onArrive: (at: { x: number; y: number }) => void,
  ): boolean {
    const index = this.floors.findIndex(
      ({ puzzle }) => puzzle.floor === portal.floor,
    );
    const floor = this.floors[index];
    const anchor =
      floor && spotFor(floor.spots, "done", floor.puzzle.dockedCharger());
    if (!floor || !anchor) return false;
    if (!this.npc.isAvailable()) return true;

    // Only the test shortcut leaves her on another floor: what she had to
    // say there no longer applies.
    if (index !== this.current) {
      this.current = index;
      this.news = false;
    }
    this.stage = this.stageOf(floor);
    this.refresh();

    const spot = this.besideSpot(portal, anchor);
    const at = { x: spot.x, y: spot.y };
    if (spot === this.spot) {
      onArrive(at);
      return true;
    }
    this.spot = spot;
    this.npc.moveTo(spot.x, spot.y, () => onArrive(at));
    return true;
  }

  /**
   * A copy of the floor's spot, left of the elevator. It keeps the spot's
   * name, so the talks there count as clues at that spot.
   */
  private besideSpot(portal: Portal, anchor: HologramSpot): HologramSpot {
    const cached = this.besideSpots.get(portal);
    if (cached) return cached;
    const spot = { ...anchor, x: portal.x - ELEVATOR.SOFIA_BESIDE_X };
    this.besideSpots.set(portal, spot);
    return spot;
  }

  /** The floor Maria is on, where what is said now belongs. */
  currentFloor(): number | undefined {
    return this.floor()?.puzzle.floor;
  }

  private floor(): GuideFloor | undefined {
    return this.floors[this.current];
  }

  private stageOf({ puzzle }: GuideFloor): GuideStage {
    return guideStage({
      started: puzzle.isStarted(),
      solved: puzzle.isSolved(),
      repaired: puzzle.isRepaired(),
    });
  }

  private refresh() {
    this.npc.setNews(this.news);
    // Maria hands each mission out on her own when the player comes near.
    this.npc.setAutoTalk(this.stage === "intro" && this.news);
  }

  private talk() {
    const floor = this.floor();
    if (!floor) return;
    const { puzzle } = floor;
    const stage = this.stage;
    const intro =
      stage === "intro" && !this.introduced
        ? (this.floors[0]?.puzzle.introLines() ?? [])
        : [];
    const lines =
      this.tokenLines(floor, stage) ?? puzzle.lines(stage, this.news, intro);
    if (lines.length === 0) return;

    puzzle.trackClueOpened(this.spot?.name ?? this.npc.getName());

    this.scene.events.emit(
      GameEvents.SHOW_DIALOGUE_REQUEST,
      lines,
      () => this.onTalkComplete(floor, stage),
      { x: this.npc.x, y: this.npc.y },
    );
  }

  /**
   * Once a floor is done and its last lines heard, Sof-IA's talk there is the
   * token warning while the floor's portal up asks for more tokens.
   */
  private tokenLines(
    floor: GuideFloor,
    stage: GuideStage,
  ): DialogueLine[] | undefined {
    if (stage !== "done" || this.news) return undefined;
    return this.tokenWarning?.(floor.puzzle.floor);
  }

  /**
   * Closing the intro hands the mission out, which unlocks the puzzle. On a
   * floor without a challenge, switch or boss the terminal turns on right
   * away, so Maria goes straight to the repair spot. `MISSION_ACCEPTED` goes
   * out once she took her spot, so a listener can send her away.
   */
  private onTalkComplete(floor: GuideFloor, stage: GuideStage) {
    if (floor !== this.floor() || stage !== this.stage) return;
    const missionId = floor.puzzle.missionId;
    if (stage === "intro" && missionId) {
      this.introduced = true;
      this.questManager.setStatus(missionId, QuestStatus.COLLECTING);
      this.stage = this.stageOf(floor);
      this.moveTo(
        spotFor(floor.spots, this.stage, floor.puzzle.dockedCharger()),
      );
      this.scene.events.emit(GameEvents.MISSION_ACCEPTED, missionId);
    }
    this.news = false;
    this.refresh();
  }

  /** The puzzle or the repair of Maria's floor is done. */
  private onInfoCollected({ missionId }: { missionId: string }) {
    const floor = this.floor();
    if (!floor || floor.puzzle.missionId !== missionId) return;
    const stage = this.stageOf(floor);
    if (stage === this.stage) return;
    this.stage = stage;
    this.news = true;
    this.moveTo(spotFor(floor.spots, stage, floor.puzzle.dockedCharger()));
    this.refresh();
  }

  /**
   * Sof-IA goes up with the player, once her floor is done and the player's
   * elevator leaves for the next floor. `ELEVATOR.SOFIA_DELAY_MS` after the
   * camera leaves, she disappears, then appears on the next floor, so the
   * player sees her show up there. The player rides meanwhile, so she
   * cannot talk from her old spot.
   */
  private onPortalEntered(_from: Portal, portal: Portal) {
    const floor = this.floor();
    const next = this.floors[this.current + 1];
    if (!floor || !next || portal.floor !== next.puzzle.floor) return;
    if (this.stageOf(floor) !== "done") return;

    this.current += 1;
    this.stage = this.stageOf(next);
    this.news = true;
    const spot = spotFor(next.spots, this.stage, next.puzzle.dockedCharger());
    this.scene.time.delayedCall(ELEVATOR.SOFIA_DELAY_MS, () =>
      this.moveTo(spot),
    );
    this.refresh();
  }

  /**
   * Maria's last lines, once the level is complete. Returns false when she
   * has none, so the level shows its result right away.
   */
  farewell(): boolean {
    const last = this.floors[this.floors.length - 1];
    const lines = last?.puzzle.outroLines() ?? [];
    if (lines.length === 0) return false;
    this.news = false;
    this.refresh();
    this.scene.events.emit(GameEvents.SHOW_DIALOGUE_REQUEST, lines, undefined, {
      x: this.npc.x,
      y: this.npc.y,
    });
    return true;
  }

  /**
   * Disappears from the current spot and shows up at the new one. Without a
   * spot for the stage, Maria stays where she is.
   */
  private moveTo(spot: HologramSpot | undefined) {
    if (!spot || spot === this.spot) return;
    this.spot = spot;
    this.npc.moveTo(spot.x, spot.y);
  }

  destroy() {
    this.questManager.off("info-collected", this.onInfoCollected, this);
    this.scene.events.off(
      GameEvents.PORTAL_ENTERED,
      this.onPortalEntered,
      this,
    );
  }
}
