import { apiClient } from "./api/client";

export interface UserCollectibleRecord {
  id: string;
  userId: string;
  collectibleId: string;
  collectibleType: "COLLECTIBLE";
  levelId: string;
  collectedAt: string;
}

export async function getUserCollectibles(
  userId: string,
  options?: {
    levelId?: string;
    collectibleType?: "COLLECTIBLE";
  },
): Promise<UserCollectibleRecord[]> {
  const params = new URLSearchParams();
  if (options?.levelId) params.set("levelId", options.levelId);
  if (options?.collectibleType) {
    params.set("collectibleType", options.collectibleType);
  }
  const query = params.toString();
  const url = query
    ? `/scores/${userId}/collectibles?${query}`
    : `/scores/${userId}/collectibles`;
  const res = await apiClient.get<UserCollectibleRecord[]>(url);
  return res.data;
}

export async function saveUserCollectibles(
  userId: string,
  collectibles: Array<{
    collectibleId: string;
    collectibleType: "COLLECTIBLE";
    levelId: string;
  }>,
): Promise<void> {
  await apiClient.post(`/scores/${userId}/collectibles`, { collectibles });
}
