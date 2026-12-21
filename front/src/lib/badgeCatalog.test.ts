import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { LEVEL_REGISTRY } from "@/game/data/LevelConfig";
import { parseMapBadges } from "@/game/systems/mapImages";
import {
  AI_TOKEN_BADGE_LEVELS,
  AI_TOKEN_LEVELS_STAT,
  aiTokenBadgeProgress,
  BADGE_CATALOG,
  badgeIconPath,
} from "./badgeCatalog";

const ASSETS = join(__dirname, "../../public/assets");

describe("BADGE_CATALOG", () => {
  it("has unique ids", () => {
    const ids = BADGE_CATALOG.map((badge) => badge.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it.each(
    BADGE_CATALOG.map((badge) => [badge.id, badge]),
  )("%s has its image in public/assets/badges", (_id, badge) => {
    expect(existsSync(join(ASSETS, badgeIconPath(badge.icon_key)))).toBe(true);
  });

  it.each(
    Object.values(LEVEL_REGISTRY).map((level) => [level.id, level]),
  )("every Badge object in the %s map is in the catalog", (_id, level) => {
    const map = JSON.parse(readFileSync(join(ASSETS, level.map.json), "utf8"));
    for (const spot of parseMapBadges(map.layers)) {
      expect(BADGE_CATALOG.map((badge) => badge.id)).toContain(spot.badgeId);
    }
  });
});

describe("aiTokenBadgeProgress", () => {
  it("counts only the levels the all-tokens badge asks for", () => {
    expect(aiTokenBadgeProgress([])).toBe(0);
    expect(aiTokenBadgeProgress(["level_01", "office"])).toBe(1);
    expect(aiTokenBadgeProgress(["level_02", "level_01"])).toBe(2);
  });

  it("reaches the goal of the all-tokens badge with every level", () => {
    const badge = BADGE_CATALOG.find(
      (entry) => entry.stat_required === AI_TOKEN_LEVELS_STAT,
    );
    expect(badge?.goal_value).toBe(
      aiTokenBadgeProgress([...AI_TOKEN_BADGE_LEVELS]),
    );
  });

  it.each(
    AI_TOKEN_BADGE_LEVELS.map((id) => [id]),
  )("%s is a level of the registry", (id) => {
    expect(Object.values(LEVEL_REGISTRY).map((level) => level.id)).toContain(
      id,
    );
  });
});
