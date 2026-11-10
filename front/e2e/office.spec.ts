import {
  advanceDialogue,
  challengeAnswer,
  expect,
  levelContent,
  lineSpeaker,
  lineText,
  placeMarli,
  pressE,
  skipBriefing,
  test,
  waitForGameReady,
} from "./fixtures";

interface ChatContent {
  briefing: string[];
  terminal: { label: string };
  mission: { start: string };
  labels: { send: string; doubt: string };
  analysis: { enter: string };
}

test("Rodrigo briefs Marli once, when the office opens", async ({ page }) => {
  const chat = await levelContent<ChatContent>(page, "chat.json");
  await page.goto("/game");
  await waitForGameReady(page);

  const rodrigo = page.getByText(lineSpeaker(chat.briefing[0]), {
    exact: true,
  });
  await expect(rodrigo).toBeVisible();

  // SPACE plays every line, then closes the dialogue.
  const lastLine = page.getByText(lineText(chat.briefing.at(-1) ?? ""), {
    exact: true,
  });
  await advanceDialogue(page, lastLine);
  await page.keyboard.press("Space");
  await expect(lastLine).toBeHidden();

  // Closing the computer gives Marli back without the briefing again.
  await placeMarli(page, "Computer");
  await pressE(page);
  const terminal = page.getByRole("dialog", { name: chat.terminal.label });
  await expect(terminal).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(terminal).toBeHidden();
  await expect(rodrigo).toBeHidden();

  // Opening it again starts over on the mission card.
  await placeMarli(page, "Computer");
  await pressE(page);
  await expect(
    terminal.getByRole("button", { name: chat.mission.start }),
  ).toBeEnabled();
});

test("ESC skips the briefing, and the computer opens the archive", async ({
  page,
}) => {
  // The office load, then the archive load.
  test.slow();
  const chat = await levelContent<ChatContent>(page, "chat.json");
  await page.goto("/game");
  await waitForGameReady(page);
  await skipBriefing(page);

  await placeMarli(page, "Computer");
  await pressE(page);
  const terminal = page.getByRole("dialog", { name: chat.terminal.label });
  await expect(terminal).toBeVisible();

  for (const label of [
    chat.mission.start,
    chat.labels.send,
    chat.labels.doubt,
    chat.analysis.enter,
  ]) {
    await terminal.getByRole("button", { name: label }).click();
  }
  await expect(terminal).toBeHidden();

  // Only the archive has floor 1, so its challenge answers once it loads.
  await expect(async () => {
    expect(await challengeAnswer(page, 1)).toMatch(/^SW_/);
  }).toPass({ timeout: 60_000 });
  await waitForGameReady(page);
});
