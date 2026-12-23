import type { Page } from "@playwright/test";
import type { DialogueLine } from "../src/shared/dialogue/speakerLine";

import {
  advanceDialogue,
  aiTokenCounter,
  expect,
  expectCanvasNotBlank,
  finalLine,
  floorIndicator,
  introVideoSkip,
  levelContent,
  lineText,
  pauseMenu,
  placeMarli,
  pressE,
  skipBriefing,
  test,
  waitForGameReady,
} from "./fixtures";

/** Floors the `?andar=N` shortcut accepts. See `game/data/devStart.ts`. */
const SHORTCUT_FLOORS = [2, 3, 4];

/** `?andar=5` counts all four floors as done and opens Sof-IA's farewell. */
const AFTER_LAST_FLOOR = 5;

/** The video Rodrigo's call plays after his line about the TV news. */
const FASE_2_VIDEO = "/assets/videos/Introducao_fase_2.mp4";

/** The office's light once the blackout reaches it, after that video. */
const OFFICE_BLACKOUT_AMBIENT = 0x56607a;

/** The scene's ambient light, as an RGB integer. */
function ambientColor(page: Page) {
  return page.evaluate(() => window.__desconfiaTest?.ambientColor() ?? null);
}

interface ChatContent {
  terminal: { label: string };
}

interface CallsContent {
  debriefing: DialogueLine[];
}

/** The office conversation that leads to the archive. */
interface TerminalChat {
  terminal: { label: string };
  mission: { label: string; start: string };
  labels: { send: string; doubt: string };
  analysis: { enter: string };
}

/** The clock of level 2, which no other level has. */
function missionClock(page: Page) {
  return page.locator("#game-overlay").getByRole("timer");
}

/**
 * Opens the computer with E and plays its conversation to the end, which
 * loads the level it leads to. Returns once the terminal is gone.
 */
async function enterArchive(page: Page, chat: TerminalChat) {
  const terminal = page.getByRole("dialog", { name: chat.terminal.label });
  await expect(async () => {
    await pressE(page);
    await expect(terminal).toBeVisible({ timeout: 1_000 });
  }).toPass({ timeout: 10_000 });
  await expect(
    terminal.getByRole("region", { name: chat.mission.label }),
  ).toBeVisible();
  for (const label of [
    chat.mission.start,
    chat.labels.send,
    chat.labels.doubt,
    chat.analysis.enter,
  ]) {
    await terminal.getByRole("button", { name: label }).click();
  }
  await expect(terminal).toBeHidden();
}

/**
 * Index of Rodrigo's line about the TV news, the line the Fase 2 video
 * follows. The unit test of the chat content ties the video to it.
 */
function newsLine(debriefing: readonly DialogueLine[]): number {
  const index = debriefing.findIndex((line) =>
    line.text.includes("plantão na TV"),
  );
  if (index < 0) throw new Error("The debriefing has no TV news line");
  return index;
}

/** A dialogue bubble on screen. Its button reads CONTINUAR or FECHAR. */
function dialogueBubble(page: Page) {
  return page.getByText(/^(CONTINUAR|FECHAR)$/);
}

/**
 * Plays `?andar=5` up to the result panel. SPACE advances Sof-IA's
 * farewell, which ends the level. Returns the panel's title.
 */
async function finishLevel(page: Page) {
  await page.goto(`/game?andar=${AFTER_LAST_FLOOR}`);
  await waitForGameReady(page);
  const resultTitle = page.getByRole("heading", { name: "Fase concluída" });
  await expect(async () => {
    await page.keyboard.press("Space");
    await expect(resultTitle).toBeVisible({ timeout: 1_000 });
  }).toPass({ timeout: 40_000 });
  return resultTitle;
}

test("the office boots and draws the level", async ({ page }) => {
  await page.goto("/game");
  await waitForGameReady(page);
  await expectCanvasNotBlank(page);
});

test("the home page keeps the query when it redirects to the game", async ({
  page,
}) => {
  // The redirect happens on the server, so the game does not need to load.
  await page.goto("/?andar=2", { waitUntil: "commit" });
  await expect(page).toHaveURL(/\/game\?andar=2$/);
});

for (const floor of SHORTCUT_FLOORS) {
  test(`?andar=${floor} starts the archive on floor ${floor}`, async ({
    page,
  }) => {
    const shortcutApplied = page.waitForEvent("console", {
      predicate: (message) =>
        message.text() === `[Game] Test shortcut: started on floor ${floor}`,
    });
    await page.goto(`/game?andar=${floor}`);
    await shortcutApplied;
    await waitForGameReady(page);
    await expectCanvasNotBlank(page);
  });
}

test("?andar=5 ends the level with full marks and returns to the office", async ({
  page,
}) => {
  // One level load, Sof-IA's farewell, the office load and Rodrigo's call.
  test.slow();
  const { debriefing } = await levelContent<CallsContent>(page, "calls.json");
  const floor = floorIndicator(page);

  const resultTitle = await finishLevel(page);

  // The shortcut counts every floor as done without errors.
  await expect(page.getByTestId("total-points")).toHaveText("100");
  await expect(
    page.getByRole("img", { name: /estrelas$/ }),
  ).toHaveAccessibleName(/^(\d+) de \1 estrelas$/);

  await page
    .getByRole("button", { name: "Retornar para o escritório" })
    .click();
  await expect(resultTitle).toBeHidden();
  // The office has no floors, so the floor leaving the HUD marks the office.
  await expect(floor).toBeHidden();
  // Nor AI tokens: the counter of the archive goes with it.
  await expect(aiTokenCounter(page)).toBeHidden();
  await waitForGameReady(page);
  await expectCanvasNotBlank(page);

  // Rodrigo calls about the report. SPACE plays his lines up to the news.
  const firstLine = page.getByText(lineText(debriefing[0]), {
    exact: true,
  });
  await expect(firstLine).toBeVisible({ timeout: 15_000 });
  // The office keeps its light until the video shows the blackout.
  expect(await ambientColor(page)).not.toBe(OFFICE_BLACKOUT_AMBIENT);
  const news = newsLine(debriefing);
  await advanceDialogue(
    page,
    page.getByText(lineText(debriefing[news]), { exact: true }),
  );

  // SPACE past the news plays the Fase 2 video, and ESC skips it.
  const cutscene = page.getByTestId("cutscene");
  await expect(async () => {
    await page.keyboard.press("Space");
    await expect(introVideoSkip(page)).toBeVisible({ timeout: 1_000 });
  }).toPass({ timeout: 10_000 });
  await expect(cutscene.locator("video")).toHaveAttribute("src", FASE_2_VIDEO);
  await page.keyboard.press("Escape");
  await expect(cutscene).toBeHidden();

  // The game holds the call while the office lights dim, then goes on.
  await expect(dialogueBubble(page)).toHaveCount(0);
  await expect.poll(() => ambientColor(page)).toBe(OFFICE_BLACKOUT_AMBIENT);

  // The call goes on with Marli's answer. SPACE plays every line left.
  await expect(
    page.getByText(lineText(debriefing[news + 1]), { exact: true }),
  ).toBeVisible();
  const lastLine = page.getByText(lineText(finalLine(debriefing)), {
    exact: true,
  });
  await advanceDialogue(page, lastLine);
  await page.keyboard.press("Space");
  await expect(lastLine).toBeHidden();

  // Marli came back by the computer, which now leads to level 2. Its
  // conversation ends in the archive, where the clock of level 2 runs.
  const level2 = await levelContent<TerminalChat>(
    page,
    "chat.json",
    "level_02",
  );
  await enterArchive(page, level2);
  await expect(missionClock(page)).toBeVisible({ timeout: 60_000 });
});

test("ESC before the TV news cuts to the Fase 2 video, which ends the call", async ({
  page,
}) => {
  // One level load, Sof-IA's farewell, the office load and Rodrigo's call.
  test.slow();
  const chat = await levelContent<ChatContent>(page, "chat.json");
  const { debriefing } = await levelContent<CallsContent>(page, "calls.json");

  await finishLevel(page);
  await page
    .getByRole("button", { name: "Retornar para o escritório" })
    .click();
  await waitForGameReady(page);

  // ESC on Rodrigo's first line skips his lines and plays the video.
  await expect(
    page.getByText(lineText(debriefing[0]), { exact: true }),
  ).toBeVisible({ timeout: 15_000 });
  await page.keyboard.press("Escape");
  const cutscene = page.getByTestId("cutscene");
  await expect(introVideoSkip(page)).toBeVisible();
  await expect(cutscene.locator("video")).toHaveAttribute("src", FASE_2_VIDEO);

  // A new ESC skips the video, and no line of the call comes back.
  await page.keyboard.press("Escape");
  await expect(cutscene).toBeHidden();
  await expect(dialogueBubble(page)).toHaveCount(0);
  await expect.poll(() => ambientColor(page)).toBe(OFFICE_BLACKOUT_AMBIENT);

  // Marli hangs up by the computer, so E opens it.
  const terminal = page.getByRole("dialog", { name: chat.terminal.label });
  await expect(async () => {
    await pressE(page);
    await expect(terminal).toBeVisible({ timeout: 1_000 });
  }).toPass({ timeout: 10_000 });
});

test("after level 1, a reload opens the office on level 2", async ({
  page,
}) => {
  // One level load, Sof-IA's farewell and two office loads.
  test.slow();
  const level1 = await levelContent<{ briefing: DialogueLine[] }>(
    page,
    "calls.json",
  );
  const level2 = await levelContent<TerminalChat>(
    page,
    "chat.json",
    "level_02",
  );

  await finishLevel(page);
  await page
    .getByRole("button", { name: "Retornar para o escritório" })
    .click();
  await waitForGameReady(page);
  await expect(dialogueBubble(page)).toHaveCount(1, { timeout: 15_000 });

  // The saved progress outlives the reload: no Fase 1 video, no briefing.
  await page.goto("/game");
  await waitForGameReady(page);
  await expect(page.getByTestId("cutscene")).toBeHidden();
  // The blackout already reached the office.
  await expect.poll(() => ambientColor(page)).toBe(OFFICE_BLACKOUT_AMBIENT);
  await placeMarli(page, "Computer");
  await expect(
    page.getByText(lineText(level1.briefing[0]), { exact: true }),
  ).toBeHidden();
  await expect(dialogueBubble(page)).toHaveCount(0);

  await enterArchive(page, level2);
  await expect(missionClock(page)).toBeVisible({ timeout: 60_000 });
});

test("level 2 starts with the AI tokens level 1 ended with", async ({
  page,
}) => {
  // Two archive loads and a reload.
  test.slow();
  const level2 = await levelContent<TerminalChat>(
    page,
    "chat.json",
    "level_02",
  );

  // Level 1 is done and ended with 3 tokens, as the game saves it. The
  // script runs again on the reload, so it seeds only an empty store.
  await page.addInitScript(() => {
    const guestId = "e2e-guest";
    const key = "desconfia:guest:persistence:v1";
    if (localStorage.getItem(key)) return;
    localStorage.setItem("desconfia_fallback_guest_id", guestId);
    const completedAt = "2026-11-27T00:00:00.000Z";
    localStorage.setItem(
      key,
      JSON.stringify({
        version: 1,
        guests: {
          [guestId]: {
            scores: [],
            collectiblesByLevel: {},
            events: [],
            progression: {
              currentLevel: 2,
              totalStars: 3,
              completedLevels: {
                level_01: { completedAt, score: 16, stars: 3 },
              },
              clues: {},
              aiTokens: {
                level_01: {
                  version: 1,
                  balance: 3,
                  collected: 6,
                  spent: 3,
                  completedAt,
                },
              },
            },
          },
        },
      }),
    );
  });

  await page.goto("/game");
  await waitForGameReady(page);
  await placeMarli(page, "Computer");
  await enterArchive(page, level2);
  await expect(missionClock(page)).toBeVisible({ timeout: 60_000 });
  await expect(aiTokenCounter(page)).toHaveText("x 3");

  // A reload opens the office, and level 2 starts with the same 3 tokens.
  await page.goto("/game");
  await waitForGameReady(page);
  await placeMarli(page, "Computer");
  await enterArchive(page, level2);
  await expect(missionClock(page)).toBeVisible({ timeout: 60_000 });
  await expect(aiTokenCounter(page)).toHaveText("x 3");
});

test.describe("HUD keys", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/game");
    await waitForGameReady(page);
    // The briefing's dialogue holds Tab and Escape while it plays.
    await skipBriefing(page);
  });

  test("Escape pauses the game and continues it", async ({ page }) => {
    const menu = pauseMenu(page);
    await expect(menu).toBeHidden();
    await page.keyboard.press("Escape");
    await expect(menu).toBeVisible();
    await expect(menu).toContainText("Controles");
    // The office is no phase, so there is nothing to leave.
    await expect(
      menu.getByRole("button", { name: "VOLTAR AO ESCRITÓRIO" }),
    ).toBeHidden();
    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();
  });

  test("E at the office board opens the badges, Escape and FECHAR shut it", async ({
    page,
  }) => {
    const panel = page.getByRole("dialog", { name: "CONQUISTAS" });

    // B no longer opens them.
    await page.keyboard.press("b");
    await expect(panel).toBeHidden();

    await placeMarli(page, "BadgeBoard");
    await expect(async () => {
      await pressE(page);
      await expect(panel).toBeVisible({ timeout: 2_000 });
    }).toPass({ timeout: 20_000 });
    await expect(panel.getByRole("listitem")).toHaveCount(8);
    await page.keyboard.press("Escape");
    await expect(panel).toBeHidden();
    // ESC closed the panel and did not pause.
    await expect(pauseMenu(page)).toBeHidden();

    await pressE(page);
    await expect(panel).toBeVisible();
    await panel.getByRole("button", { name: "FECHAR" }).click();
    await expect(panel).toBeHidden();
  });
});
