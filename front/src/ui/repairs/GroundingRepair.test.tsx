import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fireEvent, render, screen } from "@testing-library/react";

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

function correctAnswers() {
  return Object.fromEntries(claims.map((c) => [c.id, c.answer]));
}

function renderGrounding() {
  const props = { onAttempt: jest.fn(), onSolved: jest.fn() };
  render(
    <RepairModal label="Terminal" closeLabel="Fechar" onClose={jest.fn()}>
      <GroundingRepair instanceId={INSTANCE} content={content} {...props} />
    </RepairModal>,
  );
  return props;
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
    const answers: Record<string, string> = correctAnswers();
    delete answers[claims[0]?.id ?? ""];
    useGameUIStore.getState().setRepairProgress(INSTANCE, answers);
    const { onAttempt } = renderGrounding();

    expect(
      screen.getByRole("button", { name: content.grounding.confirmLabel }),
    ).toBeDisabled();
    confirmWithKeyboard();
    expect(onAttempt).not.toHaveBeenCalled();
  });

  it("reports a wrong attempt with how many claims missed", () => {
    const answers = correctAnswers();
    const [first, second] = claims;
    if (!first || !second) throw new Error("need two claims");
    answers[first.id] = second.answer === first.answer ? "f3" : second.answer;
    useGameUIStore.getState().setRepairProgress(INSTANCE, answers);
    const { onAttempt, onSolved } = renderGrounding();

    confirmWithKeyboard();

    expect(onAttempt).toHaveBeenCalledWith({ correct: false, wrongCount: 1 });
    expect(onSolved).not.toHaveBeenCalled();
  });

  it("reports the solve when every claim points to its source", () => {
    useGameUIStore.getState().setRepairProgress(INSTANCE, correctAnswers());
    const { onAttempt, onSolved } = renderGrounding();

    confirmWithKeyboard();

    expect(onAttempt).toHaveBeenCalledWith({ correct: true, wrongCount: 0 });
    expect(onSolved).toHaveBeenCalledTimes(1);
  });
});
