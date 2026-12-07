import type { Locator, Page } from "@playwright/test";
import { expect, levelContent } from "./fixtures";

// Plays each repair panel to the end, with the answers read from the same
// content files the game loads. Each function starts with the panel open
// and returns once its dialog closes.

interface PromptContent {
  terminal: string;
  validateLabel: string;
  /** A distractor has no category. */
  blocks: { id: string; category?: string }[];
}

interface GroundingContent {
  terminal: string;
  confirmLabel: string;
  targets: { id: string }[];
  claims: { id: string; answer: string }[];
}

type Verdict = "confere" | "contestar" | "sem-evidencia";

interface VerificationContent {
  terminal: string;
  labels: {
    testimony: string;
    next: string;
    confirm: string;
    contest: string;
    noEvidence: string;
  };
  segments: { evidence: string[]; verdict: Verdict }[];
}

interface SupervisionContent {
  terminal: string;
  confirmLabel: string;
  answer: string;
  decisions: { id: string; label: string }[];
  chatReturn: { finishLabel: string };
}

function repairDialog(page: Page, terminal: string): Locator {
  return page.getByRole("dialog", { name: terminal });
}

/**
 * Drags each block that has a category onto its field, then validates. The
 * distractors stay in the pool.
 */
export async function playPrompt(page: Page) {
  const content = await levelContent<PromptContent>(
    page,
    "repairs/prompt.json",
  );
  const dialog = repairDialog(page, content.terminal);
  await expect(dialog).toBeVisible();

  for (const block of content.blocks) {
    if (block.category === undefined) continue;
    await dragOnto(
      page,
      dialog.getByTestId(`block-${block.id}`),
      dialog.getByTestId(`zone-${block.category}`),
    );
  }
  await dialog.getByRole("button", { name: content.validateLabel }).click();
  await expect(dialog).toBeHidden();
}

/**
 * dnd-kit starts a drag after the pointer moves 4 px and drops on the zone
 * under the pointer, so the move goes in steps.
 */
async function dragOnto(page: Page, from: Locator, to: Locator) {
  await from.scrollIntoViewIfNeeded();
  const start = await from.boundingBox();
  if (!start) throw new Error("The block is not on screen");
  await page.mouse.move(start.x + start.width / 2, start.y + start.height / 2);
  await page.mouse.down();
  await page.mouse.move(
    start.x + start.width / 2 + 10,
    start.y + start.height / 2 + 10,
    { steps: 1 },
  );
  await to.scrollIntoViewIfNeeded();
  const end = await to.boundingBox();
  if (!end) throw new Error("The zone is not on screen");
  await page.mouse.move(end.x + end.width / 2, end.y + end.height / 2, {
    steps: 2,
  });
  await page.mouse.up();
}

/**
 * Turns each claim's carousel from the empty slide to its answer, then
 * checks. The slides are the targets with the empty one in the middle, as
 * the panel builds them.
 */
export async function playGrounding(page: Page) {
  const content = await levelContent<GroundingContent>(
    page,
    "repairs/grounding.json",
  );
  const dialog = repairDialog(page, content.terminal);
  await expect(dialog).toBeVisible();

  const ids = content.targets.map((target) => target.id);
  const middle = Math.floor(ids.length / 2);
  const slides = [...ids.slice(0, middle), null, ...ids.slice(middle)];
  const empty = slides.indexOf(null);

  for (const claim of content.claims) {
    const row = dialog.getByTestId(`claim-${claim.id}`);
    const steps = slides.indexOf(claim.answer) - empty;
    const button = row.getByRole("button", {
      name: steps < 0 ? "Anterior" : "Próximo",
    });
    for (let i = 0; i < Math.abs(steps); i++) await button.click();
  }
  await dialog.getByRole("button", { name: content.confirmLabel }).click();
  await expect(dialog).toBeHidden();
}

/**
 * For each segment, turns the evidence carousel to the segment's first
 * evidence, when it has one, and clicks the segment's verdict. A used
 * register leaves the carousel, so the turns are counted on the cards it
 * shows.
 */
export async function playVerification(page: Page) {
  const content = await levelContent<VerificationContent>(
    page,
    "repairs/verification.json",
  );
  const dialog = repairDialog(page, content.terminal);
  await expect(dialog).toBeVisible();

  const cards = dialog.getByTestId("evidence-card");
  const { labels } = content;
  const verdictLabel: Record<Verdict, string> = {
    confere: labels.confirm,
    contestar: labels.contest,
    "sem-evidencia": labels.noEvidence,
  };
  const next = dialog.getByRole("button", { name: labels.next });
  let locked = false;

  for (const [i, segment] of content.segments.entries()) {
    await expect(
      dialog.getByText(
        `${labels.testimony} ${i + 1}/${content.segments.length}`,
      ),
    ).toBeVisible();

    const key = segment.evidence[0];
    if (key !== undefined) {
      // SEM EVIDÊNCIA stays selected and locks the carousel. W moves the
      // cursor up to CONTESTAR, which unlocks it.
      if (locked) await page.keyboard.press("w");
      // The track holds two copies of the cards.
      const keys = [
        ...new Set(
          await cards.evaluateAll((els) =>
            els.map((el) => el.getAttribute("data-key") ?? ""),
          ),
        ),
      ];
      const selected = await cards
        .and(dialog.locator('[data-selected="true"]'))
        .first()
        .getAttribute("data-key");
      const clicks =
        (keys.indexOf(key) - keys.indexOf(selected ?? "") + keys.length) %
        keys.length;
      for (let n = 0; n < clicks; n++) {
        await expect(next).toBeEnabled();
        await next.click();
      }
    }

    const action = dialog.getByRole("button", {
      name: verdictLabel[segment.verdict],
      exact: true,
    });
    // The line types letter by letter on timers, which crawl while software
    // WebGL holds the main thread.
    await expect(action).toBeEnabled({ timeout: 90_000 });
    await action.click();
    locked = segment.verdict === "sem-evidencia";
  }
  await expect(dialog).toBeHidden();
}

/** Picks the right decision, registers it and closes the revised answer. */
export async function playSupervision(page: Page) {
  const content = await levelContent<SupervisionContent>(
    page,
    "repairs/supervision.json",
  );
  const dialog = repairDialog(page, content.terminal);
  await expect(dialog).toBeVisible();

  const right = content.decisions.find(
    (decision) => decision.id === content.answer,
  );
  if (!right) throw new Error(`No decision "${content.answer}"`);
  await dialog
    .getByRole("radio", { name: new RegExp(`^${right.label}`) })
    .click();
  await dialog.getByRole("button", { name: content.confirmLabel }).click();

  const finish = dialog.getByRole("button", {
    name: content.chatReturn.finishLabel,
  });
  await expect(finish).toBeEnabled();
  await finish.click();
  await expect(dialog).toBeHidden();
}
