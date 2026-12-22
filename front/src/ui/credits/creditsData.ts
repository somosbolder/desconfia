export interface CreditEntry {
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
 */
export const CREDITS_SECTIONS: CreditSection[] = [
  {
    heading: "Realização",
    entries: [{ name: "XXXXX", url: "https://www.nono.com/" }],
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
        name: "XXXX XXXXX",
        url: "https://www.linkedin.com/in/nonono/",
      },
    ],
  },
  {
    heading: "Oficina de Games",
    entries: [
      {
        name: "Felipe Fernandes",
        url: "https://mentoriasgamesbr.ementor.com.br/mentor/felipefernandes/",
      },
      {
        name: "Thiago Croft",
        url: "https://www.instagram.com/thiagocroft/",
      },
      {
        name: "Matheus Viana",
        url: "https://www.linkedin.com/in/matheus-viana-viuge-antunes-380587246/",
      },
      { name: "Rodrigo Mendes", url: "https://rodoes.art/3d-work" },
      {
        name: "Gabriel Salgado",
        url: "https://www.linkedin.com/in/abg2jz/",
      },
      {
        name: "Tamir Nadav (in memoriam)",
        url: "https://linkedin.com/in/aquajew",
      },
      { name: "Antônio Ibrahine", url: "https://www.antonioibrahine.com/" },
      { name: "Daniel Martins", url: "https://linktr.ee/dmaisumoficial" },
    ],
  },
  {
    heading: "Apresentação",
    entries: [
      {
        name: "César Augusto do Nascimento",
        url: "https://www.linkedin.com/in/cesaran42/",
      },
      {
        name: "Fabrício De Martino",
        url: "https://www.instagram.com/mediadorcriativo/",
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
    heading: "Músicas",
    entries: [{ name: "XXXX", url: "https://www.nono.com" }],
  },
  {
    heading: "Efeitos Sonoros",
    entries: [{ name: "XXXX", url: "https://nono.com" }],
  },
  {
    heading: "Ícones",
    entries: [{ name: "XXX", url: "https://www.nono.com" }],
  },
  {
    heading: "Agradecimentos",
    entries: [{ name: "NONO", url: "https://nono.com" }],
  },
];
