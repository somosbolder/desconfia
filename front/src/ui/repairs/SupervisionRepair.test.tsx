import { readFileSync } from "node:fs";
import { join } from "node:path";
import { act, fireEvent, render, screen } from "@testing-library/react";

import {
  parseRepairContent,
  type RepairContentBundle,
} from "@/shared/repairs/content";
import { useGameUIStore } from "@/ui/state/game-ui-store";

import { RepairModal } from "./RepairModal";
import { REVEAL_STEP_MS, SupervisionRepair } from "./SupervisionRepair";

const INSTANCE = "PH_4";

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
const { supervision } = content;
const { chatReturn } = supervision;
const flawed = content.verification.segments.filter(
  (s) => s.verdict !== "confere",
);

function decision(id: string) {
  const found = supervision.decisions.find((d) => d.id === id);
  if (!found) throw new Error(`no decision ${id}`);
  return found;
}

const right = decision(supervision.answer);
const wrong = supervision.decisions.find((d) => d.id !== supervision.answer);

function renderSupervision() {
  const props = { onAttempt: jest.fn(), onSolved: jest.fn() };
  render(
    <RepairModal label="Terminal" closeLabel="Fechar" onClose={jest.fn()}>
      <SupervisionRepair instanceId={INSTANCE} content={content} {...props} />
    </RepairModal>,
  );
  return props;
}

const button = (name: string) => screen.getByRole("button", { name });
const marks = (selector: string) =>
  [...document.querySelectorAll(selector)].map((m) => m.textContent);

/** Picks the right decision with the keyboard and registers it. */
function registerRight() {
  const steps = supervision.decisions.indexOf(right) + 1;
  for (let i = 0; i < steps; i++) {
    fireEvent.keyDown(window, { key: "d" });
  }
  fireEvent.keyDown(window, { key: "Enter" });
}

describe("SupervisionRepair", () => {
  beforeEach(() => {
    useGameUIStore.getState().resetRepairs();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("shows Maria's response with the verification flaws marked", () => {
    renderSupervision();
    expect(marks("mark[data-flaw]")).toEqual(flawed.map((s) => s.text));
  });

  it("keeps the confirm button disabled until a decision is picked", () => {
    const { onAttempt } = renderSupervision();
    expect(button(supervision.confirmLabel)).toBeDisabled();
    fireEvent.keyDown(window, { key: "Enter" });
    expect(onAttempt).not.toHaveBeenCalled();
  });

  it("explains a wrong decision, counts it and lets the player choose again", () => {
    if (!wrong) throw new Error("need a wrong decision");
    const { onAttempt, onSolved } = renderSupervision();

    fireEvent.click(
      screen.getByRole("radio", { name: new RegExp(wrong.label) }),
    );
    fireEvent.click(button(supervision.confirmLabel));

    expect(onAttempt).toHaveBeenCalledWith({
      correct: false,
      wrongCount: 1,
      choices: [wrong.id],
      choice: wrong.id,
    });
    expect(screen.getByText(supervision.wrongTitle)).toBeInTheDocument();
    expect(screen.getByText(wrong.feedback)).toBeInTheDocument();
    expect(onSolved).not.toHaveBeenCalled();
    expect(button(supervision.confirmLabel)).toBeEnabled();
  });

  it("goes back to the chat after the right decision and revises each flaw", () => {
    jest.useFakeTimers();
    const { onAttempt, onSolved } = renderSupervision();

    registerRight();

    expect(onAttempt).toHaveBeenCalledWith({
      correct: true,
      wrongCount: 0,
      choices: [right.id],
      choice: right.id,
    });
    expect(screen.getByText(chatReturn.title)).toBeInTheDocument();
    expect(marks("mark[data-fixed]")).toEqual([]);
    expect(button(chatReturn.finishLabel)).toBeDisabled();

    for (const _ of flawed) {
      act(() => jest.advanceTimersByTime(REVEAL_STEP_MS));
    }

    expect(marks("mark[data-fixed]")).toEqual(flawed.map((s) => s.fixed));
    expect(marks("mark[data-flaw]")).toEqual([]);
    expect(screen.getByText(right.feedback)).toBeInTheDocument();
    for (const line of chatReturn.closing) {
      expect(screen.getByText(line)).toBeInTheDocument();
    }
    expect(onSolved).not.toHaveBeenCalled();

    fireEvent.keyDown(window, { key: "Enter" });
    expect(onSolved).toHaveBeenCalledTimes(1);
  });

  it("opens straight on the revised chat once the decision is registered", () => {
    useGameUIStore
      .getState()
      .setRepairProgress(INSTANCE, { selected: right.id, solved: true });
    const { onAttempt, onSolved } = renderSupervision();

    expect(marks("mark[data-fixed]")).toEqual(flawed.map((s) => s.fixed));
    fireEvent.click(button(chatReturn.finishLabel));
    expect(onAttempt).not.toHaveBeenCalled();
    expect(onSolved).toHaveBeenCalledTimes(1);
  });

  it("keeps the picked decision when the terminal opens again", () => {
    useGameUIStore
      .getState()
      .setRepairProgress(INSTANCE, { selected: right.id, solved: false });
    renderSupervision();
    expect(
      screen.getByRole("radio", { name: new RegExp(right.label) }),
    ).toHaveAttribute("aria-checked", "true");
    expect(button(supervision.confirmLabel)).toBeEnabled();
  });
});
