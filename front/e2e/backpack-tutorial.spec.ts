import type { Page } from "@playwright/test";
import {
  advanceDialogue,
  expect,
  introVideoSkip,
  placeMarli,
  test,
  waitForGameReady,
} from "./fixtures";

const MINUTE_MS = 60_000;

function tutorial(page: Page) {
  return page.getByRole("dialog", { name: "Como usar a mochila" });
}

function clockMs(page: Page) {
  return page.evaluate(() => window.__desconfiaTest?.missionClockMs() ?? null);
}

/** Sof-IA hands the first mission out on her own once Marli is near. */
async function meetSofia(page: Page) {
  await placeMarli(page, "HS_1_P");
  await advanceDialogue(page, tutorial(page));
}

test("Fase 2: the backpack tutorial follows Sof-IA's first lines and holds the clock", async ({
  page,
}) => {
  // Sof-IA's whole presentation, at the few frames a second software WebGL
  // draws.
  test.setTimeout(180_000);
  await page.goto("/game?fase=2");
  await waitForGameReady(page);
  await meetSofia(page);

  const held = await clockMs(page);
  await page.waitForTimeout(2_000);
  expect(await clockMs(page)).toBe(held);

  const panel = tutorial(page);
  await expect(
    panel.getByRole("heading", { name: "Pegar blocos de contexto" }),
  ).toBeVisible();
  await panel.getByRole("button", { name: "Próximo" }).click();
  await expect(
    panel.getByRole("heading", { name: "Soltar blocos" }),
  ).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(
    panel.getByRole("heading", { name: "Peso da mochila" }),
  ).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(panel).toBeHidden();
  await expect.poll(() => clockMs(page)).toBeLessThan(held ?? 0);
});

test("Fase 2: the backpack tutorial shows again after a retry", async ({
  page,
}) => {
  // Two level loads and Sof-IA's presentation twice.
  test.setTimeout(300_000);
  const gameOver = page.getByRole("dialog", { name: "MISSÃO NÃO CONCLUÍDA" });

  await page.goto("/game?fase=2");
  await waitForGameReady(page);
  await meetSofia(page);
  await page.keyboard.press("Escape");
  await expect(tutorial(page)).toBeHidden();

  await page.evaluate(
    (ms) => window.__desconfiaTest?.skipMissionClock(ms),
    12 * MINUTE_MS,
  );
  await expect(introVideoSkip(page)).toBeVisible();
  await page.keyboard.press("Escape");
  await gameOver.getByRole("button", { name: "TENTAR NOVAMENTE" }).click();
  await expect.poll(() => clockMs(page)).toBeLessThan(12 * MINUTE_MS);

  await meetSofia(page);
  await expect(tutorial(page)).toBeVisible();
});
