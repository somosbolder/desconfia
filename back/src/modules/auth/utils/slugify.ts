/**
 * Lowercase, hyphenated, ASCII-only slug from a display name. Empty when the
 * name has no letter or digit.
 */
export function toSlug(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * The base candidate for `institutionSlug`. Never used as-is when a
 * collision is possible; callers must check uniqueness and disambiguate
 * (see `InstitutionSlugService`).
 */
export function slugify(name: string): string {
  return toSlug(name) || "instituicao";
}
