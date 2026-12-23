import {
  test as base,
  expect,
  type Locator,
  type Page,
} from "@playwright/test";
import {
  type DialogueLine,
  SPEAKER_NAMES,
} from "../src/shared/dialogue/speakerLine";

/** Same-origin requests that may fail without anything being wrong. */
const EXPECTED_FAILED_REQUESTS = [
  // LevelCinematic probes for an optional intro, and no level ships one yet.
  /\/intro\/intro_config\.json$/,
];

/** Console errors that are not the game's. */
const IGNORED_CONSOLE_ERRORS = [
  // posthog-js logs its own network trouble. The stub below answers it.
  /^\[PostHog\.js\]/,
];

const posthogHost = new URL(
  process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://us.i.posthog.com",
).host;

function isPostHogRequest(url: URL): boolean {
  return url.host === posthogHost || url.hostname.endsWith(".posthog.com");
}

type Fixtures = {
  /** Uncaught errors, console errors and failed requests seen so far. */
  pageProblems: string[];
};

/**
 * Every test fails when the page throws, logs an error or gets a failed
 * same-origin response. PostHog gets a stub answer, so test runs never
 * reach analytics.
 */
export const test = base.extend<Fixtures>({
  pageProblems: [
    async ({ page, baseURL }, use) => {
      const origin = new URL(baseURL as string).origin;
      const problems: string[] = [];

      await page.route(
        (url) => isPostHogRequest(url),
        (route) =>
          route.request().resourceType() === "script"
            ? route.fulfill({ contentType: "text/javascript", body: "" })
            : route.fulfill({ json: {} }),
      );

      page.on("pageerror", (error) => {
        problems.push(`Uncaught error: ${error.message}`);
      });
      page.on("console", (message) => {
        if (message.type() !== "error") return;
        const text = message.text();
        // Chrome also logs every failed request, with its URL as location.
        // Same-origin ones are caught below from the response. Third-party
        // ones, like Google Fonts on a flaky network, are not the game's.
        const source = message.location().url;
        const failedLoad = text.startsWith("Failed to load resource");
        if (
          IGNORED_CONSOLE_ERRORS.some((pattern) => pattern.test(text)) ||
          (failedLoad && !source.startsWith(origin)) ||
          EXPECTED_FAILED_REQUESTS.some((pattern) => pattern.test(source))
        ) {
          return;
        }
        problems.push(`Console error: ${text} (${source})`);
      });
      page.on("response", (response) => {
        const url = response.url();
        if (response.status() < 400 || new URL(url).origin !== origin) return;
        if (EXPECTED_FAILED_REQUESTS.some((pattern) => pattern.test(url))) {
          return;
        }
        problems.push(`HTTP ${response.status()}: ${url}`);
      });
      page.on("requestfailed", (request) => {
        const url = request.url();
        const failure = request.failure()?.errorText ?? "unknown";
        // The browser aborts requests it no longer needs, such as media
        // range requests and requests cut short by a navigation.
        if (new URL(url).origin !== origin || failure === "net::ERR_ABORTED") {
          return;
        }
        problems.push(`Request failed, ${failure}: ${url}`);
      });

      await use(problems);

      expect(problems, "The page reported problems").toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };

/**
 * Waits until a level is playable: the canvas exists, the HUD is up and the
 * loading screen, which stays at least 5 s, is gone.
 */
export async function waitForGameReady(page: Page) {
  await expect(page.locator("#game-container canvas")).toBeVisible();
  // Without WebGL, Phaser falls back to Canvas, which skips the lights, so
  // the test would no longer see the game players see.
  const hasWebGL = await page.evaluate(
    () => document.createElement("canvas").getContext("webgl") !== null,
  );
  expect(
    hasWebGL,
    "Chromium has no WebGL. Without a usable GPU, run with E2E_SOFTWARE_GL=1.",
  ).toBe(true);
  // The HUD only mounts after the Game scene emits game:started, so the
  // loading screen hidden after this point means the level finished loading.
  // The intro video hides the HUD while it plays, and its skip button only
  // shows once the loading screen is gone.
  await expect(pauseButton(page).or(introVideoSkip(page))).toBeVisible();
  await expect(page.getByText(/^Carregando/)).toBeHidden();
}

/** The pause button in the HUD. */
export function pauseButton(page: Page) {
  return page.locator("#game-overlay").getByRole("button", { name: "Pausar" });
}

/** The pause menu. */
export function pauseMenu(page: Page) {
  return page.getByRole("dialog", { name: "JOGO PAUSADO" });
}

/** Distinct colors a drawn level shows, well above a cleared canvas. */
const MIN_DISTINCT_COLORS = 16;

/** Fails when the canvas shows a flat color, as when WebGL draws nothing. */
export async function expectCanvasNotBlank(page: Page) {
  // The HUD and the Next.js dev badge are hidden for the shot, so only
  // what the game drew counts.
  const png = await page.locator("#game-container canvas").screenshot({
    style: "#game-overlay, nextjs-portal { display: none !important; }",
  });
  const distinctColors = await page.evaluate(async (base64) => {
    const bytes = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
    const bitmap = await createImageBitmap(
      new Blob([bytes], { type: "image/png" }),
    );
    const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
    const context = canvas.getContext("2d");
    if (!context) return 0;
    context.drawImage(bitmap, 0, 0);
    const { data } = context.getImageData(0, 0, bitmap.width, bitmap.height);
    const colors = new Set<number>();
    for (let i = 0; i < data.length; i += 4) {
      colors.add((data[i] << 16) | (data[i + 1] << 8) | data[i + 2]);
    }
    return colors.size;
  }, png.toString("base64"));

  expect(distinctColors).toBeGreaterThanOrEqual(MIN_DISTINCT_COLORS);
}

/** Waits for the test hook the Game scene installs. See `game/data/testApi.ts`. */
async function waitForTestApi(page: Page) {
  await page.waitForFunction(() => window.__desconfiaTest !== undefined);
}

/**
 * Puts Marli next to the Tiled object with this name, on the ground. A talk
 * that just closed can hold her for a few frames, and Rodrigo's call holds
 * her until she puts the phone away, so the placement is retried.
 */
export async function placeMarli(page: Page, objectName: string) {
  await waitForTestApi(page);
  await expect(async () => {
    await page.evaluate(
      (name) => window.__desconfiaTest?.placeMarli(name),
      objectName,
    );
  }).toPass({ timeout: 10_000 });
}

/** Tiled name of the right switch, charger or chip on a floor. */
export async function challengeAnswer(
  page: Page,
  floor: number,
): Promise<string> {
  await waitForTestApi(page);
  const answer = await page.evaluate(
    (n) => window.__desconfiaTest?.challengeAnswer(n) ?? null,
    floor,
  );
  if (!answer) throw new Error(`Floor ${floor} has no challenge answer`);
  return answer;
}

/** Solves a floor's challenge without errors, up to its unlocked terminal. */
export async function solveChallenge(page: Page, floor: number) {
  await waitForTestApi(page);
  await page.evaluate((n) => window.__desconfiaTest?.solveChallenge(n), floor);
}

/**
 * Presses E long enough for Phaser to see it. Software WebGL draws a few
 * frames a second, so a plain press can start and end between two frames.
 */
export async function pressE(page: Page) {
  await page.keyboard.down("e");
  await page.waitForTimeout(500);
  await page.keyboard.up("e");
}

/** Presses W, which takes the elevator Marli stands at, held like `pressE`. */
export async function pressUp(page: Page) {
  await page.keyboard.down("w");
  await page.waitForTimeout(500);
  await page.keyboard.up("w");
}

/**
 * Collects up to `count` AI tokens still on the map, in Tiled order, as if
 * Marli touched them. Resolves with how many.
 */
export async function collectAiTokens(
  page: Page,
  count: number,
): Promise<number> {
  await waitForTestApi(page);
  return page.evaluate(
    (n) => window.__desconfiaTest?.collectAiTokens(n) ?? 0,
    count,
  );
}

/** The HUD counter of AI tokens. Its text reads `x N`. */
export function aiTokenCounter(page: Page) {
  return page
    .locator("#game-overlay")
    .getByRole("status", { name: /^Tokens de IA: \d+$/ });
}

/** Presses SPACE through a dialogue until `until` shows. */
export async function advanceDialogue(page: Page, until: Locator) {
  await expect(async () => {
    await page.keyboard.press("Space");
    await expect(until).toBeVisible({ timeout: 1_000 });
  }).toPass({ timeout: 40_000 });
}

/** A content file of level 1, from the same server the game loads it from. */
export async function levelContent<T>(
  page: Page,
  path: string,
  levelId = "level_01",
): Promise<T> {
  const response = await page.request.get(
    `/assets/data/levels/${levelId}/${path}`,
  );
  expect(response.ok(), `GET ${path}`).toBe(true);
  return (await response.json()) as T;
}

/** Who says a dialogue line, by the name the dialogue shows. */
export function lineSpeaker(line: DialogueLine): string {
  return line.speaker ? SPEAKER_NAMES[line.speaker] : "";
}

/** What a dialogue line says. */
export function lineText(line: DialogueLine): string {
  return line.text;
}

/** The line at an index of a dialogue, which the test must have. */
export function lineAt(
  lines: readonly DialogueLine[],
  index: number,
): DialogueLine {
  const line = lines.at(index);
  if (!line) throw new Error(`The dialogue has no line ${index}`);
  return line;
}

/** The last line of a dialogue, which the test must have. */
export function finalLine(lines: readonly DialogueLine[]): DialogueLine {
  return lineAt(lines, -1);
}

/** The skip button of the intro video, shown while it plays. */
export function introVideoSkip(page: Page) {
  return page.getByTestId("cutscene").getByRole("button", { name: "Pular" });
}

/**
 * Gets past the intro video, which opens the office once per run, until
 * Rodrigo's briefing shows. It skips the video with ESC while it plays. A
 * browser that cannot play it hands the game back on its own.
 */
export async function skipIntroVideo(page: Page) {
  const { briefing } = await levelContent<{ briefing: DialogueLine[] }>(
    page,
    "calls.json",
  );
  const speaker = page.getByText(lineSpeaker(briefing[0]), { exact: true });
  const skip = introVideoSkip(page);
  await expect(async () => {
    if (await skip.isVisible()) await page.keyboard.press("Escape");
    await expect(speaker).toBeVisible({ timeout: 1_000 });
  }).toPass({ timeout: 30_000 });
}

/**
 * Waits for Rodrigo's briefing, which opens the office once per run, and
 * skips it with ESC. It plays as a call on Marli's phone, after the ringing,
 * and the dialogue holds the office keys while it plays.
 */
export async function skipBriefing(page: Page) {
  const { briefing } = await levelContent<{ briefing: DialogueLine[] }>(
    page,
    "calls.json",
  );
  const speaker = page.getByText(lineSpeaker(briefing[0]), { exact: true });
  await skipIntroVideo(page);
  await page.keyboard.press("Escape");
  await expect(speaker).toBeHidden();
}

/** The HUD objective, shown while it is this step. */
export function objectiveStep(page: Page, text: string) {
  return page
    .locator("#game-overlay")
    .getByText(text, { exact: true })
    .filter({ visible: true });
}

/**
 * Waits until the HUD objective moves past a step, which happens once the
 * step is done. Check first that the step showed, or this passes at once.
 */
export async function expectStepDone(page: Page, text: string) {
  await expect(objectiveStep(page, text)).toBeHidden();
}

/** The floor Marli is on, in the HUD. */
export function floorIndicator(page: Page) {
  return page
    .locator("#game-overlay")
    .getByRole("status", { name: /^Andar \d+ de \d+$/ });
}
