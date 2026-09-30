import type { BadgeConfig } from "../game/types/BadgeTypes";
import { apiClient } from "./api/client";
import { MOCK_BADGES } from "./badges.mock";

export type { BadgeConfig };

export interface ServerBadgeConfig {
  id: string;
  name: string;
  description: string;
  iconUrl: string;
  type: string;
  statRequired: string | null;
  condition: string;
  goalValue: number;
  createdAt: string;
}

export interface FetchBadgesOptions {
  // "guest" serves the bundled catalog. Without it, the catalog comes from
  // GET /badges.
  source?: "guest";
}

export async function fetchBadges(
  options: FetchBadgesOptions = {},
): Promise<BadgeConfig[]> {
  if (options.source === "guest") {
    return MOCK_BADGES;
  }

  const res = await apiClient.get<ServerBadgeConfig[]>("/badges");
  const badges = res.data;

  return badges.map((b) => ({
    id: b.id,
    name: b.name,
    description: b.description,
    stat_required: b.statRequired ?? "",
    condition: b.condition,
    goal_value: b.goalValue,
    icon_key: b.iconUrl.split("/").pop()?.replace(".png", "") ?? b.id,
  }));
}
