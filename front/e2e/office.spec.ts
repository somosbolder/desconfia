import {
  challengeAnswer,
  expect,
  levelContent,
  placeMarli,
  pressE,
  test,
  waitForGameReady,
} from "./fixtures";

interface ChatContent {
  terminal: { label: string };
  mission: { start: string };
  labels: { send: string; doubt: string };
  analysis: { enter: string };
}

test("the office computer opens the archive", async ({ page }) => {
  // The office load, then the archive load.
  test.slow();
  const chat = await levelContent<ChatContent>(page, "chat.json");
  await page.goto("/game");
  await waitForGameReady(page);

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
