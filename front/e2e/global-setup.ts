import type { FullConfig } from "@playwright/test";

/** Text the game page carries in its <title>. See `app/layout.tsx`. */
const GAME_TITLE = "<title>DesconfIA</title>";

/**
 * Fails fast with a clear message when the dev container is not up, or when
 * another app holds the port.
 */
export default async function globalSetup(config: FullConfig) {
  const baseURL = config.projects[0]?.use.baseURL;
  if (!baseURL) throw new Error("playwright.config.ts has no baseURL.");

  let page: string;
  try {
    const response = await fetch(new URL("/game", baseURL), {
      signal: AbortSignal.timeout(30_000),
    });
    page = await response.text();
  } catch {
    throw new Error(
      `The game does not answer at ${baseURL}. Start it with \`make up\` and run the suite again.`,
    );
  }

  if (!page.includes(GAME_TITLE)) {
    throw new Error(
      `${baseURL}/game is not DesconfIA. Another app may hold the port. Set FRONTEND_PORT to the port the game runs on.`,
    );
  }
}
