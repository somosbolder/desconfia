import { readFileSync } from "node:fs";
import { join } from "node:path";
import { act, fireEvent, render, screen } from "@testing-library/react";

import {
  parseRepairContent,
  type RepairContentBundle,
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
const { segments, maxIntegrity, noEvidence } = content.verification;
const evidenceKeys = [
  ...content.sources.flatMap((s) => s.items.map((_, i) => `${s.id}-${i}`)),
  noEvidence.key,
];
const INSTANCE = "PH_3";

function renderVerification() {
  const props = { onAttempt: jest.fn(), onSolved: jest.fn() };
  const view = render(
    <RepairModal label="Terminal" closeLabel="Fechar" onClose={jest.fn()}>
      <VerificationRepair instanceId={INSTANCE} content={content} {...props} />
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

/** Skips the typing, picks the evidence and presents it with the action. */
function present(evidenceKey: string, action: "confere" | "contestar") {
  finishTyping();
  act(() => fakeApi.scrollTo(evidenceKeys.indexOf(evidenceKey)));
  const wanted = action === "confere" ? 0 : 1;
  if (currentAction !== wanted) {
    fireEvent.keyDown(window, { key: "s" });
    currentAction = wanted;
  }
  fireEvent.keyDown(window, { key: "Enter" });
}

function rightAnswer(index: number) {
  const seg = segments[index];
  if (!seg) throw new Error(`no segment ${index}`);
  return {
    key: seg.evidence[0] ?? "",
    action: seg.flaw ? ("contestar" as const) : ("confere" as const),
  };
}

function wrongAnswer(index: number) {
  const right = rightAnswer(index);
  return {
    key: right.key,
    action:
      right.action === "confere"
        ? ("contestar" as const)
        : ("confere" as const),
  };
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
    expect(onAttempt).toHaveBeenCalledWith({ correct: false, wrongCount: 1 });
    expect(integrity()).toBe(maxIntegrity - 1);
  });

  it("shows the hint after two wrong presentations on the same segment", () => {
    const { onAttempt } = renderVerification();
    const wrong = wrongAnswer(0);
    present(wrong.key, wrong.action);
    expect(screen.queryByText(segments[0]?.hint ?? "")).not.toBeInTheDocument();

    present(wrong.key, wrong.action);
    expect(onAttempt).toHaveBeenCalledTimes(2);
    expect(screen.getByText(segments[0]?.hint ?? "")).toBeInTheDocument();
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
  });

  it("reports the solve after the last segment is confirmed", () => {
    const { onAttempt, onSolved } = renderVerification();

    segments.forEach((_, i) => {
      const right = rightAnswer(i);
      present(right.key, right.action);
      act(() => jest.advanceTimersByTime(1000));
    });

    expect(onAttempt).toHaveBeenCalledTimes(segments.length);
    expect(onAttempt).toHaveBeenLastCalledWith({
      correct: true,
      wrongCount: 0,
    });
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
  });
});
