import {
  advanceDialogue,
  challengeAnswer,
  expect,
  expectStepDone,
  objectiveStep,
  placeMarli,
  pressE,
  test,
  waitForGameReady,
} from "./fixtures";
import { playPrompt } from "./repairs";

const POWER_STEP = "Religar o terminal de Instrução";
const REPAIR_STEP = "Consertar o terminal de Instrução";

test("floor 1: Sof-IA's mission, the right switch and the prompt repair", async ({
  page,
}) => {
  // Sof-IA's talk, the switch, the power-on and eight drags, at the few
  // frames a second software WebGL draws.
  test.setTimeout(300_000);
  await page.goto("/game?andar=1");
  await waitForGameReady(page);

  // Sof-IA hands the mission out on her own once Marli is near.
  await placeMarli(page, "HS_1_P");
  await advanceDialogue(page, objectiveStep(page, POWER_STEP));

  await placeMarli(page, await challengeAnswer(page, 1));
  await pressE(page);
  await expectStepDone(page, POWER_STEP);

  // The terminal unlocks after its power-on animation, so E is retried.
  await placeMarli(page, "PH_1");
  const terminal = page.getByRole("dialog", {
    name: "Terminal de Instruções Corrompidas",
  });
  await expect(async () => {
    await pressE(page);
    await expect(terminal).toBeVisible({ timeout: 3_000 });
  }).toPass({ timeout: 60_000 });

  await playPrompt(page);
  await expectStepDone(page, REPAIR_STEP);
});
