import type { RepairKind } from "../../shared/repairs/content";

/**
 * Which repair terminal each map placeholder opens, keyed by the `id`
 * property of the PlaceholderInstance object in Tiled.
 */
export const REPAIR_BY_PLACEHOLDER_ID: Record<string, RepairKind> = {
  instrucao: "prompt",
  evidencia: "grounding",
  verificacao: "verification",
  supervisao: "supervision",
  contexto: "context",
  ambiguidade: "ambiguity",
  protocolo: "protocol",
};

export function getRepairKind(
  placeholderId: string | string[],
): RepairKind | null {
  const id = Array.isArray(placeholderId) ? placeholderId[0] : placeholderId;
  return (id && REPAIR_BY_PLACEHOLDER_ID[id]) || null;
}
