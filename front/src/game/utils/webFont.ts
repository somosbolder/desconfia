/**
 * Runs `onLoaded` once the browser has the web font, given as the CSS
 * `font` shorthand, e.g. `600 56px "Pixelify Sans"`. Phaser draws text
 * with whatever font is there at that moment, and the page only fetches a
 * web font when something uses it, so world text that a direct `?andar`
 * boot creates first would keep the fallback font. A failed load is only
 * logged: the text keeps the fallback, and the game goes on.
 */
export function afterFontLoads(font: string, onLoaded: () => void): void {
  if (typeof document === "undefined" || !document.fonts) return;
  document.fonts
    .load(font)
    .then(() => onLoaded())
    .catch((error: unknown) => {
      console.warn(`[webFont] Could not load ${font}`, error);
    });
}
