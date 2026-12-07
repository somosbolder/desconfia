import { readFileSync } from "node:fs";
import { join } from "node:path";
import { act, render } from "@testing-library/react";

import {
  parseRepairContent,
  type RepairContentBundle,
} from "@/shared/repairs/content";
import { useGameUIStore } from "@/ui/state/game-ui-store";

import { GroundingRepair } from "./GroundingRepair";

// Fake Embla: records the options of every render and lets the test fire
// "select" as if the player had picked a slide.
const optionsSeen: { startIndex?: number }[] = [];
const selectHandlers: (() => void)[] = [];
let selectedSnap = 0;

const fakeApi = {
  on(event: string, fn: () => void) {
    if (event === "select") selectHandlers.push(fn);
    return fakeApi;
  },
  off() {
    return fakeApi;
  },
  selectedScrollSnap: () => selectedSnap,
  scrollSnapList: () => [],
  scrollProgress: () => 0,
  slidesInView: () => [],
  slideNodes: () => [],
  internalEngine: () => ({
    slideRegistry: [],
    options: { loop: true },
    slideLooper: { loopPoints: [] },
  }),
  scrollPrev: jest.fn(),
  scrollNext: jest.fn(),
  scrollTo: jest.fn(),
};

jest.mock("embla-carousel-react", () => ({
  __esModule: true,
  default: (options: { startIndex?: number }) => {
    optionsSeen.push(options);
    return [jest.fn(), fakeApi];
  },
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

type Progress = {
  answers: Record<string, string | undefined>;
  locked: string[];
};

function renderGrounding(content: RepairContentBundle) {
  render(
    <GroundingRepair
      instanceId="PH_2"
      content={content}
      onAttempt={jest.fn()}
      onSolved={jest.fn()}
    />,
  );
}

/** Every row shares the fake Embla, so a pick reaches every carousel. */
function pick(snap: number) {
  selectedSnap = snap;
  act(() => {
    for (const fire of selectHandlers) fire();
  });
}

function progress(): Progress {
  return useGameUIStore.getState().repairProgress.PH_2 as Progress;
}

describe("GroundingRepair carousel", () => {
  beforeEach(() => {
    useGameUIStore.getState().resetRepairs();
    optionsSeen.length = 0;
    selectHandlers.length = 0;
  });

  it("keeps the carousel options stable after a pick, so Embla does not reinit", () => {
    renderGrounding(loadContent());
    const startIndexes = new Set(optionsSeen.map((o) => o.startIndex));

    pick(0);

    expect(Object.values(progress().answers).some(Boolean)).toBe(true);
    expect(new Set(optionsSeen.map((o) => o.startIndex))).toEqual(startIndexes);
  });

  it("a locked claim keeps its answer when its carousel reports a pick", () => {
    const content = loadContent();
    const [open, ...locked] = content.grounding.claims;
    if (!open) throw new Error("no claims");
    useGameUIStore.getState().setRepairProgress("PH_2", {
      answers: Object.fromEntries(locked.map((c) => [c.id, c.answer])),
      locked: locked.map((c) => c.id),
    });
    renderGrounding(content);

    // The first slide is the first target, which no locked claim answers.
    pick(0);

    const { answers } = progress();
    expect(answers[open.id]).toBe(content.grounding.targets[0]?.id);
    for (const claim of locked) {
      expect(answers[claim.id]).toBe(claim.answer);
    }
  });
});
