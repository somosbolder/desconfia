import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fireEvent, render, screen, within } from "@testing-library/react";

import {
  parseRepairContent,
  type RepairContentBundle,
} from "@/shared/repairs/content";
import { useGameUIStore } from "@/ui/state/game-ui-store";

import { GroundingRepair } from "./GroundingRepair";
import { RepairModal } from "./RepairModal";

const INSTANCE = "PH_2";

function loadContent(): RepairContentBundle {
  const read = (name: string) =>
    JSON.parse(
      readFileSync(
        join(
          __dirname,
          "../../../public/assets/data/levels/level_01/repairs",
          `${name}.json`,
        ),
        "utf8",
      ),
    );
  const result = parseRepairContent({
    frame: read("../terminal"),
    sources: read("sources"),
    prompt: read("prompt"),
    grounding: read("grounding"),
    verification: read("verification"),
    supervision: read("supervision"),
  });
  if (!result.ok) throw new Error(result.errors.join("\n"));
  return result.content;
}

const content = loadContent();
const { claims } = content.grounding;

type Answers = Record<string, string | undefined>;

function correctAnswers(): Answers {
  return Object.fromEntries(claims.map((c) => [c.id, c.answer]));
}

/** A target that is not the claim's answer. */
function otherTarget(claim: (typeof claims)[number]): string {
  const target = content.grounding.targets.find((t) => t.id !== claim.answer);
  if (!target) throw new Error("need two targets");
  return target.id;
}

function seed(answers: Answers, locked: string[] = []) {
  useGameUIStore.getState().setRepairProgress(INSTANCE, { answers, locked });
}

function progress() {
  return useGameUIStore.getState().repairProgress[INSTANCE] as {
    answers: Answers;
    locked: string[];
  };
}

function renderGrounding() {
  const props = { onAttempt: jest.fn(), onSolved: jest.fn() };
  const view = render(
    <RepairModal label="Terminal" closeLabel="Fechar" onClose={jest.fn()}>
      <GroundingRepair instanceId={INSTANCE} content={content} {...props} />
    </RepairModal>,
  );
  return { ...props, ...view };
}

/** A check where only the first claim misses. Returns the claims. */
function checkWithFirstMissed() {
  const [first, ...rest] = claims;
  if (!first) throw new Error("no claims");
  seed({ ...correctAnswers(), [first.id]: otherTarget(first) });
  const view = renderGrounding();
  confirmWithKeyboard();
  return { first, rest, ...view };
}

// The keyboard cursor starts on the first claim; S walks down to the button.
function confirmWithKeyboard() {
  for (let i = 0; i < claims.length; i++) {
    fireEvent.keyDown(window, { key: "s" });
  }
  fireEvent.keyDown(window, { key: "Enter" });
}

describe("GroundingRepair", () => {
  beforeEach(() => {
    useGameUIStore.getState().resetRepairs();
  });

  it("shows every claim and the three sources", () => {
    renderGrounding();
    for (const claim of claims) {
      expect(screen.getByText(claim.text)).toBeInTheDocument();
    }
    for (const source of content.sources) {
      expect(screen.getByText(source.title)).toBeInTheDocument();
    }
  });

  it("keeps the confirm button disabled until every claim has a source", () => {
    const answers = correctAnswers();
    delete answers[claims[0]?.id ?? ""];
    seed(answers);
    const { onAttempt } = renderGrounding();

    expect(
      screen.getByRole("button", { name: content.grounding.confirmLabel }),
    ).toBeDisabled();
    confirmWithKeyboard();
    expect(onAttempt).not.toHaveBeenCalled();
  });

  it("reports a wrong attempt with how many claims missed", () => {
    const [first] = claims;
    if (!first) throw new Error("no claims");
    seed({ ...correctAnswers(), [first.id]: otherTarget(first) });
    const { onAttempt, onSolved } = renderGrounding();

    confirmWithKeyboard();

    expect(onAttempt).toHaveBeenCalledWith(
      expect.objectContaining({ correct: false, wrongCount: 1 }),
    );
    expect(onSolved).not.toHaveBeenCalled();
  });

  it("reports the solve when every claim points to its source", () => {
    seed(correctAnswers());
    const { onAttempt, onSolved } = renderGrounding();

    confirmWithKeyboard();

    expect(onAttempt).toHaveBeenCalledWith(
      expect.objectContaining({
        correct: true,
        wrongCount: 0,
        choices: claims.map((c) => `${c.id}:${c.answer}`),
      }),
    );
    expect(onSolved).toHaveBeenCalledTimes(1);
  });

  it("locks the claims a check finds right, and leaves the misses open", () => {
    const { first, rest } = checkWithFirstMissed();

    expect(progress().locked).toEqual(rest.map((c) => c.id));
    for (const claim of rest) {
      const row = screen.getByTestId(`claim-${claim.id}`);
      expect(row).toHaveAttribute("data-locked", "true");
      for (const name of ["Anterior", "Próximo"]) {
        expect(within(row).getByRole("button", { name })).toBeDisabled();
      }
      expect(
        screen.getByTestId(`claim-feedback-${claim.id}`),
      ).toHaveTextContent(`✓ ${claim.why}`);
    }

    const missed = screen.getByTestId(`claim-${first.id}`);
    expect(missed).toHaveAttribute("data-locked", "false");
    expect(
      within(missed).getByRole("button", { name: "Próximo" }),
    ).toBeEnabled();
    expect(screen.getByTestId(`claim-feedback-${first.id}`)).toHaveTextContent(
      "✕",
    );
  });

  it("moves the cursor over the open claims only", () => {
    const { onAttempt } = checkWithFirstMissed();

    // The check put the cursor on the miss. Every claim below it is locked,
    // so one S reaches the button.
    fireEvent.keyDown(window, { key: "s" });
    fireEvent.keyDown(window, { key: "Enter" });

    expect(onAttempt).toHaveBeenCalledTimes(2);
  });

  it("keeps the locks when the terminal opens again", () => {
    const { rest, unmount } = checkWithFirstMissed();
    unmount();

    const { onAttempt } = renderGrounding();
    for (const claim of rest) {
      expect(screen.getByTestId(`claim-${claim.id}`)).toHaveAttribute(
        "data-locked",
        "true",
      );
    }
    // The cursor starts on the open claim, one S above the button.
    fireEvent.keyDown(window, { key: "s" });
    fireEvent.keyDown(window, { key: "Enter" });
    expect(onAttempt).toHaveBeenCalledTimes(1);
  });
});
