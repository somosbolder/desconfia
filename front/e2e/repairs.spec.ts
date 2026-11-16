import type { Page } from "@playwright/test";
import {
  expect,
  expectStepDone,
  placeMarli,
  pressE,
  solveChallenge,
  test,
  waitForGameReady,
} from "./fixtures";
import { playGrounding, playSupervision, playVerification } from "./repairs";

/** Starts on the floor with its challenge solved and opens its terminal. */
async function openTerminal(page: Page, floor: number, terminal: string) {
  await page.goto(`/game?andar=${floor}`);
  await waitForGameReady(page);
  await solveChallenge(page, floor);
  await placeMarli(page, `PH_${floor}`);
  const dialog = page.getByRole("dialog", { name: terminal });
  await expect(async () => {
    await pressE(page);
    await expect(dialog).toBeVisible({ timeout: 3_000 });
  }).toPass({ timeout: 60_000 });
}

test("floor 2: the grounding repair", async ({ page }) => {
  test.slow();
  await openTerminal(page, 2, "Terminal de Evidência");
  await playGrounding(page);
  await expectStepDone(page, "Consertar o terminal de Evidência");
});

test("floor 3: the verification repair", async ({ page }) => {
  // Four typed lines, see `playVerification`.
  test.setTimeout(360_000);
  await openTerminal(page, 3, "Terminal de Verificação");
  await playVerification(page);
  await expectStepDone(page, "Consertar o terminal de Verificação");
});

test("floor 4: the supervision repair ends the level", async ({ page }) => {
  test.slow();
  await openTerminal(page, 4, "Terminal de Supervisão");
  await playSupervision(page);

  // Sof-IA's farewell ends on the result panel.
  const resultTitle = page.getByRole("heading", { name: "Fase concluída" });
  await expect(async () => {
    await page.keyboard.press("Space");
    await expect(resultTitle).toBeVisible({ timeout: 1_000 });
  }).toPass({ timeout: 40_000 });
  await expect(page.getByTestId("total-points")).toHaveText("100");
});
