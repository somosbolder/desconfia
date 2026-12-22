import { readFileSync } from "node:fs";
import { join } from "node:path";
import { act, fireEvent, render, screen } from "@testing-library/react";

import {
  parseRepairContent,
  type RepairContentBundle,
  VERDICTS,
  type Verdict,
} from "@/shared/repairs/content";
import { useGameUIStore } from "@/ui/state/game-ui-store";

import { RepairModal } from "./RepairModal";
import { VerificationRepair } from "./VerificationRepair";

// Fake Embla: scrollTo moves the selection and fires "select", like a pick.
let selectedSnap = 0;
let selectHandlers: (() => void)[] = [];
const fakeApi = {
  on(event: string, fn: () => void) {
    if (event === "select") selectHandlers.push(fn);
    return fakeApi;
  },
  off(event: string, fn: () => void) {
    if (event === "select") {
      selectHandlers = selectHandlers.filter((h) => h !== fn);
    }
    return fakeApi;
  },
  selectedScrollSnap: () => selectedSnap,
  scrollTo(i: number) {
    selectedSnap = i;
    for (const fire of selectHandlers) fire();
  },
  scrollPrev: jest.fn(),
  scrollNext: jest.fn(),
  scrollSnapList: () => [],
  scrollProgress: () => 0,
  slidesInView: () => [],
  slideNodes: () => [],
  internalEngine: () => ({
    slideRegistry: [],
    options: { loop: true },
    slideLooper: { loopPoints: [] },
  }),
};

jest.mock("embla-carousel-react", () => ({
  __esModule: true,
  default: () => [jest.fn(), fakeApi],
}));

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
const { segments, maxIntegrity, labels, rules } = content.verification;
const evidenceKeys = content.sources.flatMap((s) =>
  s.items.map((_, i) => `${s.id}-${i}`),
);
const noEvidenceIndex = segments.findIndex(
  (s) => s.verdict === "sem-evidencia",
);
const INSTANCE = "PH_3";

function renderVerification(bundle: RepairContentBundle = content) {
  const props = { onAttempt: jest.fn(), onSolved: jest.fn() };
  const view = render(
    <RepairModal label="Terminal" closeLabel="Fechar" onClose={jest.fn()}>
      <VerificationRepair instanceId={INSTANCE} content={bundle} {...props} />
    </RepairModal>,
  );
  return { ...props, ...view };
}

let currentAction = 0;

// Lets the typing finish. ENTER would answer if it was already done. Each
// letter schedules the next one in an effect, so time moves in small steps.
function finishTyping() {
  for (let i = 0; i < 200; i++) {
    act(() => jest.advanceTimersByTime(30));
  }
}

/** Moves the answer cursor with S, which goes down and wraps around. */
function selectAction(action: Verdict) {
  const wanted = VERDICTS.indexOf(action);
  while (currentAction !== wanted) {
    fireEvent.keyDown(window, { key: "s" });
    currentAction = (currentAction + 1) % VERDICTS.length;
  }
}

/** The registers in the carousel, once each: the track holds two copies. */
function cardKeys(): string[] {
  const keys = screen
    .getAllByTestId("evidence-card")
    .map((card) => card.dataset.key ?? "");
  return [...new Set(keys)];
}

/** The register the carousel stands on. */
function selectedKey(): string | undefined {
  return screen
    .getAllByTestId("evidence-card")
    .find((card) => card.dataset.selected === "true")?.dataset.key;
}

/** Skips the typing, picks the evidence and presents it with the action. */
function present(evidenceKey: string | null, action: Verdict) {
  finishTyping();
  if (evidenceKey !== null) {
    const at = cardKeys().indexOf(evidenceKey);
    if (at < 0) throw new Error(`${evidenceKey} is not in the carousel`);
    act(() => fakeApi.scrollTo(at));
  }
  selectAction(action);
  fireEvent.keyDown(window, { key: "Enter" });
}

function rightAnswer(index: number) {
  const seg = segments[index];
  if (!seg) throw new Error(`no segment ${index}`);
  return { key: seg.evidence[0] ?? null, action: seg.verdict };
}

/** The right evidence with the wrong action. */
function wrongAnswer(index: number) {
  const right = rightAnswer(index);
  return {
    key: right.key ?? cardKeys()[0] ?? null,
    action:
      right.action === "confere"
        ? ("contestar" as const)
        : ("confere" as const),
  };
}

/** Answers every segment before `index` right. */
function reach(index: number) {
  for (let i = 0; i < index; i++) {
    const right = rightAnswer(i);
    present(right.key, right.action);
    act(() => jest.advanceTimersByTime(1000));
  }
}

function integrity() {
  return Number(screen.getByTestId("integrity").dataset.value);
}

describe("VerificationRepair", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    useGameUIStore.getState().resetRepairs();
    selectedSnap = 0;
    selectHandlers = [];
    currentAction = 0;
    fakeApi.scrollNext.mockClear();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("types the testimony and ENTER shows it whole", () => {
    renderVerification();
    const first = segments[0]?.text ?? "";
    expect(screen.getByTestId("testimony")).not.toHaveTextContent(first);
    fireEvent.keyDown(window, { key: "Enter" });
    expect(screen.getByTestId("testimony")).toHaveTextContent(first);
  });

  it("a wrong presentation costs integrity and reports the attempt", () => {
    const { onAttempt } = renderVerification();
    const wrong = wrongAnswer(0);

    present(wrong.key, wrong.action);

    expect(onAttempt).toHaveBeenCalledTimes(1);
    expect(onAttempt).toHaveBeenCalledWith(
      expect.objectContaining({
        correct: false,
        wrongCount: 1,
        choices: ["s1:contestar", "s1:e02-0"],
      }),
    );
    expect(integrity()).toBe(maxIntegrity - 1);
  });

  it("explains the segment after the first wrong presentation", () => {
    renderVerification();
    const explanation = segments[0]?.explanation ?? "";
    finishTyping();
    expect(screen.queryByText(explanation)).not.toBeInTheDocument();

    const wrong = wrongAnswer(0);
    present(wrong.key, wrong.action);
    expect(screen.getByText(explanation)).toBeInTheDocument();
  });

  it("confirms a segment a source backs only with that source", () => {
    const index = segments.findIndex((s) => s.verdict === "confere");
    const { onAttempt } = renderVerification();
    reach(index);
    const right = rightAnswer(index);
    const other = cardKeys().find((k) => k !== right.key) ?? null;

    present(other, "confere");
    expect(onAttempt).toHaveBeenLastCalledWith(
      expect.objectContaining({
        correct: false,
        wrongCount: 1,
      }),
    );
    present(right.key, "confere");
    expect(onAttempt).toHaveBeenLastCalledWith(
      expect.objectContaining({
        correct: true,
        wrongCount: 0,
      }),
    );
  });

  it("contests a segment a source contradicts with that source", () => {
    const index = segments.findIndex((s) => s.verdict === "contestar");
    const { onAttempt } = renderVerification();
    reach(index);
    const right = rightAnswer(index);

    present(right.key, "sem-evidencia");
    expect(onAttempt).toHaveBeenLastCalledWith(
      expect.objectContaining({
        correct: false,
        wrongCount: 1,
      }),
    );
    present(right.key, "contestar");
    expect(onAttempt).toHaveBeenLastCalledWith(
      expect.objectContaining({
        correct: true,
        wrongCount: 0,
      }),
    );
  });

  it("a segment without support takes SEM EVIDÊNCIA, not CONTESTAR, whatever card is shown", () => {
    const { onAttempt } = renderVerification();
    reach(noEvidenceIndex);

    present(cardKeys()[1] ?? null, "contestar");
    expect(onAttempt).toHaveBeenLastCalledWith(
      expect.objectContaining({
        correct: false,
        wrongCount: 1,
      }),
    );
    expect(
      screen.getByText(segments[noEvidenceIndex]?.explanation ?? ""),
    ).toBeInTheDocument();

    present(null, "sem-evidencia");
    expect(onAttempt).toHaveBeenLastCalledWith(
      expect.objectContaining({
        correct: true,
        wrongCount: 0,
      }),
    );
  });

  it("shows the rule of the selected answer", () => {
    renderVerification();
    const rule = screen.getByTestId("verdict-rule");
    for (const verdict of VERDICTS) {
      selectAction(verdict);
      act(() => jest.advanceTimersByTime(500));
      expect(rule).toHaveTextContent(rules[verdict]);
    }
  });

  it("locks the evidence while SEM EVIDÊNCIA is selected", () => {
    renderVerification();
    finishTyping();
    const lock = screen.getByTestId("evidence-lock");
    const next = screen.getByRole("button", { name: labels.next });
    expect(lock).toHaveAttribute("data-locked", "false");
    expect(next).toBeEnabled();

    selectAction("sem-evidencia");
    expect(lock).toHaveAttribute("data-locked", "true");
    expect(next).toBeDisabled();

    fireEvent.keyDown(window, { key: "d" });
    expect(fakeApi.scrollNext).not.toHaveBeenCalled();
  });

  it("collapses when integrity runs out and restarts from the first segment", () => {
    renderVerification();
    present(rightAnswer(0).key, rightAnswer(0).action);
    act(() => jest.advanceTimersByTime(1000));

    const wrong = wrongAnswer(1);
    for (let i = 0; i < maxIntegrity - 1; i++) present(wrong.key, wrong.action);
    expect(
      screen.queryByText(content.verification.labels.collapsedTitle),
    ).not.toBeInTheDocument();
    present(wrong.key, wrong.action);
    expect(
      screen.getByText(content.verification.labels.collapsedTitle),
    ).toBeInTheDocument();

    act(() => jest.advanceTimersByTime(2000));
    expect(integrity()).toBe(maxIntegrity);
    expect(
      screen.getByText(
        `${content.verification.labels.testimony} 1/${segments.length}`,
      ),
    ).toBeInTheDocument();
    // The first segment needs its register again.
    expect(cardKeys()).toEqual(evidenceKeys);
  });

  it("drops a register once its segment is done, and stands on the next one", () => {
    renderVerification();
    const first = rightAnswer(0);
    if (!first.key) throw new Error("the first segment needs a register");
    const next = evidenceKeys[evidenceKeys.indexOf(first.key) + 1];

    present(first.key, first.action);
    act(() => jest.advanceTimersByTime(1000));

    expect(cardKeys()).not.toContain(first.key);
    expect(cardKeys()).toHaveLength(evidenceKeys.length - 1);
    expect(selectedKey()).toBe(next);
  });

  it("keeps a register a later segment still needs", () => {
    const segment = (id: string) =>
      ({
        id,
        text: `Trecho ${id}.`,
        verdict: "contestar",
        evidence: ["e01-0"],
        explanation: "E01 contradiz o trecho.",
      }) as const;
    renderVerification({
      ...content,
      verification: {
        ...content.verification,
        segments: [segment("a"), segment("b")],
      },
    });

    present("e01-0", "contestar");
    act(() => jest.advanceTimersByTime(1000));

    expect(cardKeys()).toContain("e01-0");
  });

  it("reports the solve after the last segment is confirmed", () => {
    const { onAttempt, onSolved } = renderVerification();

    segments.forEach((_, i) => {
      const right = rightAnswer(i);
      present(right.key, right.action);
      act(() => jest.advanceTimersByTime(1000));
    });

    expect(onAttempt).toHaveBeenCalledTimes(segments.length);
    expect(onAttempt).toHaveBeenLastCalledWith(
      expect.objectContaining({
        correct: true,
        wrongCount: 0,
      }),
    );
    expect(onSolved).toHaveBeenCalledTimes(1);
  });

  it("restores the current segment when the terminal opens again", () => {
    const first = renderVerification();
    present(rightAnswer(0).key, rightAnswer(0).action);
    act(() => jest.advanceTimersByTime(1000));
    first.unmount();

    renderVerification();
    expect(
      screen.getByText(
        `${content.verification.labels.testimony} 2/${segments.length}`,
      ),
    ).toBeInTheDocument();
    expect(cardKeys()).not.toContain(rightAnswer(0).key);
  });
});
