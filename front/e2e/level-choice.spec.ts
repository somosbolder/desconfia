import type { Page } from "@playwright/test";
import {
  expect,
  floorIndicator,
  levelContent,
  pauseMenu,
  placeMarli,
  pressE,
  test,
  waitForGameReady,
} from "./fixtures";

/** The parts of a level's terminal chat that the test clicks through. */
interface TerminalChat {
  terminal: { label: string };
  mission: { start: string };
  labels: { send: string; doubt: string };
  analysis: { enter: string };
}

interface LevelChoiceState {
  open: boolean;
  levelIds: string[];
  cursor: number;
}

/**
 * A finished run: both levels done, and both debriefing calls heard, as the
 * game saves them. The init script runs again on every reload, so it seeds
 * only an empty store.
 */
async function seedFinishedRun(page: Page) {
  await page.addInitScript(() => {
    const guestId = "e2e-guest";
    const key = "desconfia:guest:persistence:v1";
    if (localStorage.getItem(key)) return;
    localStorage.setItem("desconfia_fallback_guest_id", guestId);
    const completedAt = "2026-11-27T00:00:00.000Z";
    localStorage.setItem(
      key,
      JSON.stringify({
        version: 1,
        guests: {
          [guestId]: {
            scores: [],
            collectiblesByLevel: {},
            events: [],
            progression: {
              currentLevel: 2,
              totalStars: 6,
              completedLevels: {
                level_01: { completedAt, score: 16, stars: 3 },
                level_02: { completedAt, score: 16, stars: 3 },
              },
              clues: {},
              aiTokens: {},
              debriefingsHeard: ["level_01", "level_02"],
            },
          },
        },
      }),
    );
  });
}

function levelChoice(page: Page): Promise<LevelChoiceState> {
  return page.evaluate(() => {
    const api = window.__desconfiaTest;
    return api ? api.levelChoice() : { open: false, levelIds: [], cursor: -1 };
  });
}

/** Presses E at the computer until the level choice is open. */
async function openLevelChoice(page: Page) {
  await expect(async () => {
    await pressE(page);
    expect((await levelChoice(page)).open).toBe(true);
  }).toPass({ timeout: 10_000 });
}

test.beforeEach(async ({ page }) => {
  await seedFinishedRun(page);
});

test("the computer offers both levels, moved with W, S and the arrows", async ({
  page,
}) => {
  await page.goto("/game");
  await waitForGameReady(page);
  await placeMarli(page, "Computer");
  await openLevelChoice(page);

  // The cursor starts on the last row, the level the computer opened before.
  await expect
    .poll(() => levelChoice(page))
    .toEqual({ open: true, levelIds: ["level_01", "level_02"], cursor: 1 });

  // The cursor stops at both ends, and does not wrap.
  await page.keyboard.press("s");
  await expect.poll(async () => (await levelChoice(page)).cursor).toBe(1);
  await page.keyboard.press("w");
  await expect.poll(async () => (await levelChoice(page)).cursor).toBe(0);
  await page.keyboard.press("w");
  await expect.poll(async () => (await levelChoice(page)).cursor).toBe(0);
  await page.keyboard.press("ArrowDown");
  await expect.poll(async () => (await levelChoice(page)).cursor).toBe(1);
  await page.keyboard.press("ArrowUp");
  await expect.poll(async () => (await levelChoice(page)).cursor).toBe(0);
});

test("Escape closes the choice without a pick and without the pause", async ({
  page,
}) => {
  await page.goto("/game");
  await waitForGameReady(page);
  await placeMarli(page, "Computer");
  await openLevelChoice(page);

  await page.keyboard.press("Escape");
  await expect.poll(async () => (await levelChoice(page)).open).toBe(false);
  await expect(pauseMenu(page)).toBeHidden();
  await expect(floorIndicator(page)).toBeHidden();
});

test("Enter picks a level, and its terminal loads it when the chat ends", async ({
  page,
}) => {
  const level1 = await levelContent<TerminalChat>(
    page,
    "chat.json",
    "level_01",
  );

  await page.goto("/game");
  await waitForGameReady(page);
  await placeMarli(page, "Computer");
  await openLevelChoice(page);
  await page.keyboard.press("w");
  await expect.poll(async () => (await levelChoice(page)).cursor).toBe(0);
  await page.keyboard.press("Enter");
  await expect.poll(async () => (await levelChoice(page)).open).toBe(false);

  // The Enter that picked the row leaves the terminal on its first step.
  const terminal = page.getByRole("dialog", { name: level1.terminal.label });
  await expect(terminal).toBeVisible();
  await expect(
    terminal.getByRole("button", { name: level1.mission.start }),
  ).toBeVisible();
  await expect(floorIndicator(page)).toBeHidden();

  for (const label of [
    level1.mission.start,
    level1.labels.send,
    level1.labels.doubt,
    level1.analysis.enter,
  ]) {
    await terminal.getByRole("button", { name: label }).click();
  }
  await expect(terminal).toBeHidden();
  await expect(floorIndicator(page)).toBeVisible({ timeout: 60_000 });
});
