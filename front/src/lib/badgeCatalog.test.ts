import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { LEVEL_REGISTRY } from "@/game/data/LevelConfig";
import { parseMapBadges } from "@/game/systems/mapImages";
import { BADGE_CATALOG, badgeIconPath } from "./badgeCatalog";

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
