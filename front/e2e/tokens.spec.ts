import type { DialogueLine } from "../src/shared/dialogue/speakerLine";
import {
  advanceDialogue,
  aiTokenCounter,
  collectAiTokens,
  expect,
  expectStepDone,
  finalLine,
  levelContent,
  lineAt,
  lineText,
  objectiveStep,
  placeMarli,
  pressE,
  pressUp,
  test,
  waitForGameReady,
} from "./fixtures";

const POWER_STEP = "Ligar o terminal de Supervisão";

interface FloorFile {
  clues?: DialogueLine[];
  tokenPortalLines?: DialogueLine[];
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

test("the floor-3 elevator asks for 3 AI tokens, and the floor-4 switch spends them", async ({
  page,
}) => {
  // Two rides, Sof-IA's move to the elevator and her floor-4 talk.
  test.slow();
  const floor3 = await levelContent<FloorFile>(page, "floors/floor_03.json");
  const floor4 = await levelContent<FloorFile>(page, "floors/floor_04.json");
  // E and SPACE advance a dialogue, so any of her lines proves the refusal.
  const tokenLines = (floor3.tokenPortalLines ?? []).map(lineText);
  expect(tokenLines.length).toBeGreaterThan(0);
  const warning = page
    .getByText(new RegExp(`^(${tokenLines.map(escapeRegExp).join("|")})$`))
    .first();

  // Floors 1 to 3 count as done, and Marli stands at the floor-4 elevator.
  await page.goto("/game?andar=4");
  await waitForGameReady(page);
  const counter = aiTokenCounter(page);
  await expect(counter).toHaveText("x 0");

  // The first W rides down. Presses during the ride do nothing. On floor 3,
  // the elevator up refuses her, and Sof-IA comes beside it to say why.
  await expect(async () => {
    await pressUp(page);
    await expect(warning).toBeVisible({ timeout: 1_500 });
  }).toPass({ timeout: 30_000 });
  await page.keyboard.press("Escape");
  await expect(warning).toBeHidden();

  expect(await collectAiTokens(page, 3)).toBe(3);
  await expect(counter).toHaveText("x 3");

  // Now the elevator takes her up, and Sof-IA hands floor 4 out on arrival.
  const firstClue = page.getByText(lineText(lineAt(floor4.clues ?? [], 0)), {
    exact: true,
  });
  await expect(async () => {
    await pressUp(page);
    await expect(firstClue).toBeVisible({ timeout: 1_500 });
  }).toPass({ timeout: 30_000 });

  // Her talk leaves the Supervisão terminal off, and the tokens unspent.
  const lastClue = page.getByText(lineText(finalLine(floor4.clues ?? [])), {
    exact: true,
  });
  await advanceDialogue(page, lastClue);
  await page.keyboard.press("Space");
  await expect(lastClue).toBeHidden();
  await expect(counter).toHaveText("x 3");
  await expect(objectiveStep(page, POWER_STEP)).toBeVisible();

  // The switch turns the terminal on, and Sof-IA spends the tokens.
  await placeMarli(page, "SW_4");
  await pressE(page);
  await expectStepDone(page, POWER_STEP);
  await expect(counter).toHaveText("x 0");
});

test("touching an AI token collects it", async ({ page }) => {
  // Floor 3 starts with Sof-IA far off screen, so no talk holds Marli.
  await page.goto("/game?andar=3");
  await waitForGameReady(page);
  const counter = aiTokenCounter(page);
  await expect(counter).toHaveText("x 0");

  await placeMarli(page, "T_6");
  await expect(counter).toHaveText("x 1");
});
