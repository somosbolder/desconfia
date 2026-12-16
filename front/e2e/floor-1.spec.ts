import type { Page } from "@playwright/test";
import type { DialogueLine } from "../src/shared/dialogue/speakerLine";
import {
  advanceDialogue,
  challengeAnswer,
  expect,
  expectStepDone,
  levelContent,
  objectiveStep,
  placeMarli,
  pressE,
  skipBriefing,
  solveChallenge,
  test,
  waitForGameReady,
} from "./fixtures";
import { playPrompt } from "./repairs";

const POWER_STEP = "Religar o terminal de Instrução";
const REPAIR_STEP = "Consertar o terminal de Instrução";

interface OfficeChat {
  terminal: { label: string };
  mission: { start: string };
  labels: { send: string; doubt: string };
  analysis: { enter: string };
}

interface TerminalFrame {
  nav: { history: string };
  panels: { history: { title: string } };
}

interface Floor1Intro {
  intro: DialogueLine[];
}

/**
 * Opens the terminal of floor 1. It unlocks after its power-on animation,
 * so E is retried.
 */
async function openTerminal(page: Page) {
  await placeMarli(page, "PH_1");
  const terminal = page.getByRole("dialog", { name: "Terminal de Instrução" });
  await expect(async () => {
    await pressE(page);
    await expect(terminal).toBeVisible({ timeout: 3_000 });
  }).toPass({ timeout: 60_000 });
  return terminal;
}

test("floor 1: Sof-IA's mission, the right switch and the prompt repair", async ({
  page,
}) => {
  // Sof-IA's talk, the switch, the power-on and four drags, at the few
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

  await openTerminal(page);
  await playPrompt(page);
  await expectStepDone(page, REPAIR_STEP);
});

test("floor 1: the terminal history keeps Sof-IA's talk after the trip from the office", async ({
  page,
}) => {
  // The office load, the archive load and Sof-IA's whole presentation.
  test.setTimeout(300_000);
  const chat = await levelContent<OfficeChat>(page, "chat.json");
  const frame = await levelContent<TerminalFrame>(page, "terminal.json");
  const { intro } = await levelContent<Floor1Intro>(
    page,
    "floors/floor_01.json",
  );
  const firstLine = intro[0]?.text ?? "";

  // Unlike `?andar`, the trip from the office restarts the game scene and
  // the UI scene with it.
  await page.goto("/game");
  await waitForGameReady(page);
  await skipBriefing(page);
  await placeMarli(page, "Computer");
  await pressE(page);
  const office = page.getByRole("dialog", { name: chat.terminal.label });
  for (const label of [
    chat.mission.start,
    chat.labels.send,
    chat.labels.doubt,
    chat.analysis.enter,
  ]) {
    await office.getByRole("button", { name: label }).click();
  }
  await expect(async () => {
    expect(await challengeAnswer(page, 1)).toMatch(/^SW_/);
  }).toPass({ timeout: 60_000 });
  await waitForGameReady(page);

  await placeMarli(page, "HS_1_P");
  await advanceDialogue(page, objectiveStep(page, POWER_STEP));
  await solveChallenge(page, 1);

  const terminal = await openTerminal(page);
  await terminal.getByRole("button", { name: frame.nav.history }).click();
  await expect(
    page.getByRole("dialog", { name: frame.panels.history.title }),
  ).toContainText(firstLine);
});
