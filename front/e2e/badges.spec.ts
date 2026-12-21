import type { Page } from "@playwright/test";
import {
  collectAiTokens,
  expect,
  placeMarli,
  pressE,
  solveChallenge,
  test,
  waitForGameReady,
} from "./fixtures";
import { playSupervision } from "./repairs";

const BADGES_KEY = "desconfia:badges:v1";
const PROGRESS_KEY = "desconfia:guest:persistence:v1";

/** The badge ids the guest unlocked, as the game saved them. */
async function unlockedBadges(page: Page): Promise<string[]> {
  return page.evaluate((key) => {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw).badgeIds as string[]) : [];
  }, BADGES_KEY);
}

/** Space plays Sof-IA's farewell up to the result panel. */
async function reachResult(page: Page) {
  const resultTitle = page.getByRole("heading", { name: "Fase concluída" });
  await expect(async () => {
    await page.keyboard.press("Space");
    await expect(resultTitle).toBeVisible({ timeout: 1_000 });
  }).toPass({ timeout: 40_000 });
}

test("Fase 1 at full marks, without hits and with every token, gives its badges", async ({
  page,
}) => {
  test.slow();
  await page.goto("/game?andar=4");
  await waitForGameReady(page);
  // The test API takes every coin left on the map.
  expect(await collectAiTokens(page, 99)).toBe(6);

  await solveChallenge(page, 4);
  await placeMarli(page, "PH_4");
  const dialog = page.getByRole("dialog", { name: "Terminal de Supervisão" });
  await expect(async () => {
    await pressE(page);
    await expect(dialog).toBeVisible({ timeout: 3_000 });
  }).toPass({ timeout: 60_000 });
  await playSupervision(page);
  await reachResult(page);
  await expect(page.getByTestId("total-points")).toHaveText("100");

  await expect
    .poll(() => unlockedBadges(page))
    .toEqual(
      expect.arrayContaining([
        "primeira_manutencao",
        "relatorio_impecavel",
        "passo_leve",
      ]),
    );
  // Only Fase 1 has all its tokens, so the all-tokens badge waits.
  expect(await unlockedBadges(page)).not.toContain("colecionador_de_tokens");
  const levels = await page.evaluate((key) => {
    const store = JSON.parse(localStorage.getItem(key) ?? "{}");
    return Object.values(store.guests ?? {}).flatMap(
      (guest) =>
        (guest as { progression?: { allAiTokensLevels?: string[] } })
          .progression?.allAiTokensLevels ?? [],
    );
  }, PROGRESS_KEY);
  expect(levels).toEqual(["level_01"]);
});

test("Fase 2 at full marks and without hits gives its badges", async ({
  page,
}) => {
  test.slow();
  // The shortcut completes the level as it loads, before the saved
  // progress reaches the game, so the all-tokens badge stays out of it.
  await page.goto("/game?fase=2&andar=5");
  await waitForGameReady(page);
  await reachResult(page);

  await expect
    .poll(() => unlockedBadges(page))
    .toEqual(
      expect.arrayContaining([
        "luminora_acesa",
        "protocolo_perfeito",
        "sem_arranhoes",
      ]),
    );
  // The shortcut skips the boss fight.
  expect(await unlockedBadges(page)).not.toContain("intocavel");
});
