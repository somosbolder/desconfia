export interface CreditEntry {
  /** The credit text, the same line `CREDITS.md` gives for the asset. */
  name: string;
  url?: string;
  license?: string;
}

export interface CreditSection {
  heading: string;
  entries: CreditEntry[];
}

/** The screen's title. */
export const CREDITS_TITLE = "Créditos";

/** The hint in the corner, and the screen's accessible name. */
export const CREDITS_CLOSE_HINT = "Aperte ESC para fechar";

/**
 * Source: https://github.com/Labs-de-Games/gameplate/issues/618#issuecomment-5285581428
 *
 * This list and `CREDITS.md` at the repository root are the same attribution
 * obligation rendered twice: one for players, one for anyone reusing the
 * assets. Several of the works here were cleared for publication on the
 * condition that credit is always given, so the two must never drift apart —
 * change both in the same pull request, and update `ASSETS-LICENSE.md` when the
 * licence terms of an entry change.
 *
 * The team's names are not here yet. Each person must confirm that their name
 * and link may be published before they are added to a section.
 */
export const CREDITS_SECTIONS: CreditSection[] = [
  {
    heading: "Equipe do DesconfIA",
    entries: [{ name: "DesconfIA, equipe do DesconfIA, CC BY 4.0" }],
  },
  {
    heading: "Guardião da Cultura",
    entries: [
      { name: "Guardião da Cultura — Labs de Games / 42 Rio — CC BY 4.0" },
    ],
  },
  {
    heading: "Assets de terceiros",
    entries: [
      {
        name: "Heavy object drop por mokasza",
        url: "https://freesound.org/s/810170/",
        license: "CC BY 4.0",
      },
      {
        name: "2D - Puzzle Elements por Jan Schneider, cores alteradas pela equipe do DesconfIA",
        url: "https://jan-schneider.itch.io/color-switches",
        license: "CC BY 4.0",
      },
      {
        name: "text_to_speech, Material Symbols do Google",
        url: "https://github.com/google/material-design-icons/blob/master/symbols/web/text_to_speech/materialsymbolsoutlined/text_to_speech_24px.svg",
        license: "Apache 2.0",
      },
      {
        name: "Sons de Kenney, kenney.nl",
        url: "https://kenney.nl/assets/category:Audio",
        license: "CC0 1.0",
      },
      {
        name: "Office Ambience por Dean-Raul_DiArchangeli, publicado por freesound_community no Pixabay",
        url: "https://pixabay.com/sound-effects/city-office-ambience-6322/",
        license: "Pixabay Content License",
      },
      {
        name: "Suspense Sci Fi Underscore Music Loop por Cyberwave-Orchestra",
        url: "https://pixabay.com/pt/music/ambiente-suspense-sci-fi-underscore-music-loop-300215/",
        license: "Pixabay Content License",
      },
      {
        name: "Telephone Electronic SFX por Sdanezis",
        url: "https://pixabay.com/sound-effects/film-special-effects-telephone-electronic-sfx-317343/",
        license: "Pixabay Content License",
      },
      {
        name: "Pulo por Leohpaz",
        url: "https://leohpaz.itch.io/90-retro-player-movement-sfx",
        license: "termos do pacote no itch.io",
      },
    ],
  },
];
