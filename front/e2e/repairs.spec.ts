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

/**
 * Collects the block on a ContextBlock object. The floor 1 blocks weigh 1,
 * so the HUD load counts them.
 */
async function collectBlock(page: Page, spot: string, carried: number) {
  const load = page.getByRole("status", {
    name: new RegExp(`^Mochila: carga ${carried} de `),
  });
  await placeMarli(page, spot);
  await expect(async () => {
    await pressE(page);
    await expect(load).toBeVisible({ timeout: 2_000 });
  }).toPass({ timeout: 20_000 });
}

test("Fase 2: the context terminal stays shut with three blocks", async ({
  page,
}) => {
  test.slow();
  await page.goto("/game?fase=2");
  await waitForGameReady(page);
  await solveChallenge(page, 1);
  for (const [i, spot] of ["CT_1", "CT_2", "CT_3"].entries()) {
    await collectBlock(page, spot, i + 1);
  }

  const terminal = page.getByRole("dialog", { name: "Terminal de Contexto" });
  const warning = page.getByText(
    "O terminal lê no máximo 2 blocos. Abra a mochila e solte um.",
  );
  await placeMarli(page, "PH_1");
  await pressE(page);
  await expect(warning).toBeVisible();
  await expect(terminal).toBeHidden();

  // Away from the terminal, so E there does not pick the block up again.
  await placeMarli(page, "CT_1");
  const backpack = page.getByRole("dialog", { name: "Mochila" });
  await expect(async () => {
    await page.keyboard.press("Tab");
    await expect(backpack).toBeVisible({ timeout: 2_000 });
  }).toPass({ timeout: 10_000 });
  await page.keyboard.press("Enter");
  await page.keyboard.press("Tab");
  await expect(backpack).toBeHidden();

  await placeMarli(page, "PH_1");
  await expect(async () => {
    await pressE(page);
    await expect(terminal).toBeVisible({ timeout: 3_000 });
  }).toPass({ timeout: 20_000 });
});
