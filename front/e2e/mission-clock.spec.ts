import type { Page } from "@playwright/test";

import {
  expect,
  introVideoSkip,
  pauseMenu,
  test,
  waitForGameReady,
} from "./fixtures";

const MINUTE_MS = 60_000;
const DEFEAT_VIDEO = "/assets/videos/Derrota_fase_2.mp4";

function clock(page: Page) {
  return page.locator("#game-overlay").getByRole("timer");
}

function clockMs(page: Page) {
  return page.evaluate(() => window.__desconfiaTest?.missionClockMs() ?? null);
}

/**
 * Waits for the clock to start, once the player has control. Before that
 * the clock holds, and skipping time does nothing.
 */
async function waitForClockRunning(page: Page) {
  await page.waitForFunction(() => window.__desconfiaTest !== undefined);
  await expect.poll(() => clockMs(page)).toBeLessThan(12 * MINUTE_MS);
}

async function skipClock(page: Page, ms: number) {
  await page.evaluate((n) => window.__desconfiaTest?.skipMissionClock(n), ms);
}

test("the office has no clock", async ({ page }) => {
  await page.goto("/game");
  await waitForGameReady(page);

  await expect(clock(page)).toBeHidden();
});

test("Fase 2 counts down from 12:00 once it is playable", async ({ page }) => {
  await page.goto("/game?fase=2");
  await waitForGameReady(page);

  await expect(clock(page)).toBeVisible();
  await expect(clock(page)).toHaveText(/^11:5\d$/);
});

test("Fase 2 alerts on critical time, ends in Game Over and retries at 12:00", async ({
  page,
}) => {
  // Two level loads.
  test.slow();
  const gameOver = page.getByRole("dialog", { name: "MISSÃO NÃO CONCLUÍDA" });

  await page.goto("/game?fase=2");
  await waitForGameReady(page);
  await waitForClockRunning(page);

  await skipClock(page, 6 * MINUTE_MS);
  await expect(
    page.getByText("TEMPO CRÍTICO: restam 6 minutos."),
  ).toBeVisible();
  await expect(
    page.locator("#game-overlay").getByText("TEMPO CRÍTICO", { exact: true }),
  ).toBeVisible();

  await skipClock(page, 6 * MINUTE_MS);
  // The defeat video plays before the panel, and ESC skips it.
  const cutscene = page.getByTestId("cutscene");
  await expect(introVideoSkip(page)).toBeVisible();
  await expect(cutscene.locator("video")).toHaveAttribute("src", DEFEAT_VIDEO);
  await expect(gameOver).toBeHidden();
  await page.keyboard.press("Escape");
  await expect(cutscene).toBeHidden();
  await expect(gameOver).toBeVisible();
  await expect(clock(page)).toHaveText("00:00");

  await gameOver.getByRole("button", { name: "TENTAR NOVAMENTE" }).click();
  await expect(gameOver).toBeHidden();
  // The level loads again behind the circle and the clock starts over,
  // once the circle opens.
  await expect.poll(() => clockMs(page)).toBe(12 * MINUTE_MS);
  await expect(clock(page)).toHaveText("12:00");
  await expect(clock(page)).toHaveText(/^11:5\d$/);
  await expect(page.getByText("TEMPO CRÍTICO", { exact: true })).toBeHidden();
});

test("the pause menu stops the clock, and can drop the phase for the office", async ({
  page,
}) => {
  // Two level loads.
  test.slow();
  const menu = pauseMenu(page);

  await page.goto("/game?fase=2");
  await waitForGameReady(page);
  await waitForClockRunning(page);

  await expect(async () => {
    await page.keyboard.press("Escape");
    await expect(menu).toBeVisible({ timeout: 1_000 });
  }).toPass({ timeout: 20_000 });
  const paused = (await clockMs(page)) ?? 0;
  await page.waitForTimeout(2_000);
  expect(await clockMs(page)).toBe(paused);

  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
  await expect.poll(() => clockMs(page)).toBeLessThan(paused);

  await page.keyboard.press("Escape");
  await menu.getByRole("button", { name: "VOLTAR AO ESCRITÓRIO" }).click();
  const confirm = page.getByRole("dialog", { name: "Voltar ao escritório?" });
  await expect(confirm).toContainText(
    "Todo o progresso desta fase será perdido.",
  );
  await confirm.getByRole("button", { name: "VOLTAR AO ESCRITÓRIO" }).click();

  // The office has no clock.
  await expect(clock(page)).toBeHidden();
  await waitForGameReady(page);
});
