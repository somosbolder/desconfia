import {
  advanceDialogue,
  aiTokenCounter,
  expect,
  expectCanvasNotBlank,
  floorIndicator,
  levelContent,
  lineText,
  pauseMenu,
  pressE,
  skipBriefing,
  test,
  waitForGameReady,
} from "./fixtures";

/** Floors the `?andar=N` shortcut accepts. See `game/data/devStart.ts`. */
const SHORTCUT_FLOORS = [2, 3, 4];

/** `?andar=5` counts all four floors as done and opens Sof-IA's farewell. */
const AFTER_LAST_FLOOR = 5;

interface ChatContent {
  debriefing: string[];
  terminal: { label: string };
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
  const chat = await levelContent<ChatContent>(page, "chat.json");
  const resultTitle = page.getByRole("heading", { name: "Fase concluída" });
  const floor = floorIndicator(page);

  await page.goto(`/game?andar=${AFTER_LAST_FLOOR}`);
  await waitForGameReady(page);

  // SPACE advances Sof-IA's farewell, which ends on the result panel.
  await expect(async () => {
    await page.keyboard.press("Space");
    await expect(resultTitle).toBeVisible({ timeout: 1_000 });
  }).toPass({ timeout: 40_000 });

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

  // Rodrigo calls about the report. SPACE plays every line, then closes.
  const firstLine = page.getByText(lineText(chat.debriefing[0]), {
    exact: true,
  });
  await expect(firstLine).toBeVisible({ timeout: 15_000 });
  const lastLine = page.getByText(lineText(chat.debriefing.at(-1) ?? ""), {
    exact: true,
  });
  await advanceDialogue(page, lastLine);
  await page.keyboard.press("Space");
  await expect(lastLine).toBeHidden();

  // Marli came back by the computer, so E opens it once she hangs up.
  const terminal = page.getByRole("dialog", { name: chat.terminal.label });
  await expect(async () => {
    await pressE(page);
    await expect(terminal).toBeVisible({ timeout: 1_000 });
  }).toPass({ timeout: 10_000 });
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

  test("B opens the badge gallery, Escape and the close button shut it", async ({
    page,
  }) => {
    const gallery = page.getByText("Galeria de Conquistas", { exact: true });

    await page.keyboard.press("b");
    await expect(gallery).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(gallery).toBeHidden();

    await page.keyboard.press("b");
    await expect(gallery).toBeVisible();
    await page.getByRole("button", { name: "Fechar galeria" }).click();
    await expect(gallery).toBeHidden();
  });
});
