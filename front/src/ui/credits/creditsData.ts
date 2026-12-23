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
 * The team sections come from the product owner's list in #472. Each person
 * must still confirm that their name and link may be published.
 */
export const CREDITS_SECTIONS: CreditSection[] = [
  {
    heading: "Realização",
    entries: [
      { name: "42 Rio", url: "https://42.rio" },
      { name: "Visit Rio" },
      { name: "ISS é Cultura" },
    ],
  },
  {
    heading: "Patrocínio",
    entries: [
      { name: "Prefeitura do Rio — Cultura" },
      { name: "Wilson Sons" },
      { name: "Vinci Compass" },
      { name: "Bemobi", url: "https://www.bemobi.com/" },
    ],
  },
  {
    heading: "Desenvolvedores",
    entries: [
      {
        name: "Alessandro Soares",
        url: "https://www.linkedin.com/in/alessandro-soares-51a08327a/",
      },
      {
        name: "César Augusto do Nascimento",
        url: "https://www.linkedin.com/in/cesaran42/",
      },
      {
        name: "Gabriel Salgado",
        url: "https://www.linkedin.com/in/abg2jz/",
      },
      {
        name: "Henrique Jarbas",
        url: "https://www.linkedin.com/in/henrique-jarbas-71a0b6bb/",
      },
      {
        name: "Yuri Faustino",
        url: "https://www.linkedin.com/in/yuri-faustino-7b08a2193/",
      },
    ],
  },
  {
    heading: "Designer",
    entries: [
      {
        name: "Ana Carla César",
        url: "https://www.linkedin.com/in/anacarlacesar/",
      },
    ],
  },
  {
    heading: "Product Owner",
    entries: [
      {
        name: "Ana Carla César",
        url: "https://www.linkedin.com/in/anacarlacesar/",
      },
    ],
  },
  {
    heading: "Tech Lead",
    entries: [
      {
        name: "João Lima",
        url: "https://www.linkedin.com/in/joao-paulo-gomes-lima-008",
      },
    ],
  },
  {
    heading: "Lives Formação Digital",
    entries: [
      {
        name: "Felipe Dórea",
        url: "https://www.linkedin.com/in/flpdorea/",
      },
      {
        name: "Rodrigo Teixeira (Bemobi)",
        url: "https://br.linkedin.com/in/rodrigoteixeira03",
      },
      {
        name: "Eduardo Nascimento (Minha Coleta)",
        url: "https://www.minhacoleta.com.br",
      },
      {
        name: "Rodrigo Cirne (Plantah)",
        url: "https://br.linkedin.com/in/rodrigo-cirne-00191b197",
      },
      { name: "Jane Mistinghini (intérprete de Libras)" },
    ],
  },
  {
    heading: "Apresentação",
    entries: [
      {
        name: "César Augusto do Nascimento",
        url: "https://www.linkedin.com/in/cesaran42/",
      },
    ],
  },
  {
    heading: "Licenças",
    entries: [
      {
        name: "Phaser",
        url: "https://phaser.io/",
        license: "MIT License — https://opensource.org/license/MIT",
      },
      {
        name: "ResponsiveVoice-NonCommercial",
        url: "https://responsivevoice.org",
        license: "Creative Commons BY-NC-ND 4.0",
      },
    ],
  },
  {
    heading: "Consultoria",
    entries: [{ name: "RKF Consultoria" }],
  },
  {
    heading: "Agradecimentos",
    entries: [{ name: "Minha Coleta" }, { name: "Plantah" }],
  },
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
