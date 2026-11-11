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

describe("GroundingRepair carousel", () => {
  beforeEach(() => {
    useGameUIStore.getState().resetRepairs();
  });

  it("keeps the carousel options stable after a pick, so Embla does not reinit", () => {
    render(
      <GroundingRepair
        instanceId="PH_2"
        content={loadContent()}
        onAttempt={jest.fn()}
        onSolved={jest.fn()}
      />,
    );
    const startIndexes = new Set(optionsSeen.map((o) => o.startIndex));

    selectedSnap = 0;
    act(() => {
      for (const fire of selectHandlers) fire();
    });

    const answers = useGameUIStore.getState().repairProgress.PH_2 as Record<
      string,
      string | undefined
    >;
    expect(Object.values(answers).some(Boolean)).toBe(true);
    expect(new Set(optionsSeen.map((o) => o.startIndex))).toEqual(startIndexes);
  });
});
