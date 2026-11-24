/** Backgrounds of the level loading screen. One is drawn per load. */
export const LOADING_BACKGROUNDS = [
  "/assets/loading/loading-arquivo.png",
  "/assets/loading/loading-ia.png",
  "/assets/loading/loading-luminora.png",
] as const;

export type LoadingBackground = (typeof LOADING_BACKGROUNDS)[number];

/** `random` returns a number in [0, 1), like `Math.random`. */
export function pickLoadingBackground(
  random: () => number = Math.random,
): LoadingBackground {
  const index = Math.min(
    LOADING_BACKGROUNDS.length - 1,
    Math.floor(random() * LOADING_BACKGROUNDS.length),
  );
  return LOADING_BACKGROUNDS[index];
}
