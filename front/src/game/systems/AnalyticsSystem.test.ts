import posthog from "posthog-js";
import { analytics } from "./AnalyticsSystem";

jest.mock("posthog-js", () => ({
  __esModule: true,
  default: { capture: jest.fn() },
}));

const capture = posthog.capture as jest.Mock;

describe("analytics", () => {
  beforeEach(() => {
    capture.mockClear();
  });

  it("sends a level start with the level as a property", () => {
    analytics.start({ level_id: "level_01", step: "level" });

    expect(capture.mock.calls).toEqual([
      ["progression_start", { level_id: "level_01", step: "level" }],
    ]);
  });

  it("sends a try at a repair with where it happened and the result", () => {
    analytics.attempt(
      { level_id: "level_01", step: "grounding", floor: 2 },
      { attempt: 1, is_correct: false, wrong_item_count: 2 },
    );

    expect(capture.mock.calls).toEqual([
      [
        "progression_attempt",
        {
          level_id: "level_01",
          step: "grounding",
          floor: 2,
          attempt: 1,
          is_correct: false,
          wrong_item_count: 2,
        },
      ],
    ]);
  });

  it("sends a puzzle completion with its counts", () => {
    analytics.complete(
      { level_id: "level_01", step: "puzzle", floor: 1 },
      { attempt_count: 3, error_count: 2, duration_ms: 40_000 },
    );

    expect(capture.mock.calls).toEqual([
      [
        "progression_complete",
        {
          level_id: "level_01",
          step: "puzzle",
          floor: 1,
          attempt_count: 3,
          error_count: 2,
          duration_ms: 40_000,
        },
      ],
    ]);
  });

  it("sends a talk with Maria as clue_open", () => {
    analytics.clueOpen({
      level_id: "level_01",
      floor: 3,
      clue_id: "maria",
      open_count: 2,
    });

    expect(capture).toHaveBeenCalledWith("clue_open", {
      level_id: "level_01",
      floor: 3,
      clue_id: "maria",
      open_count: 2,
    });
  });

  it("sends the supervision decision as the option id", () => {
    analytics.supervisionSubmit({
      level_id: "level_01",
      floor: 4,
      decision: "contest",
      is_correct: true,
      error_count: 1,
    });

    expect(capture).toHaveBeenCalledWith("supervision_submit", {
      level_id: "level_01",
      floor: 4,
      decision: "contest",
      is_correct: true,
      error_count: 1,
    });
  });
});
