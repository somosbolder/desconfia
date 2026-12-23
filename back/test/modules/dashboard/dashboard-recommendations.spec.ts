import {
  RECOMMENDATION_THRESHOLDS,
  recommendFor,
  recommendTraining,
} from "../../../src/modules/dashboard/dashboard-recommendations";
import type { DashboardChallengeDto } from "../../../src/modules/dashboard/dto/dashboard-metrics.dto";

function challenge(
  rates: Partial<
    Pick<
      DashboardChallengeDto,
      "completionRate" | "firstTryRate" | "retryRate" | "insufficient"
    >
  >,
  id: DashboardChallengeDto["id"] = "F1-VERIF",
  step: DashboardChallengeDto["step"] = "verification",
): DashboardChallengeDto {
  return {
    id,
    step,
    phase: "level_01",
    started: 20,
    insufficient: false,
    completed: 18,
    completionRate: 0.9,
    playersWithRetry: 6,
    retryRate: 0.3,
    totalRetries: 8,
    avgAttempts: 1.4,
    medianAttempts: 1,
    firstTryRate: 0.6,
    medianDurationMs: 60_000,
    ...rates,
  };
}

describe("recommendFor", () => {
  it("does not classify a challenge that fewer than 10 started", () => {
    const result = recommendFor(
      challenge({
        insufficient: true,
        completionRate: null,
        firstTryRate: null,
        retryRate: null,
      }),
    );

    expect(result.level).toBe("insufficient");
    expect(result.rule).toBe("R0");
    expect(result.indicators).toEqual([]);
    expect(result.action).toMatch(/^Dados insuficientes/);
  });

  it("does not classify a challenge with no attempt", () => {
    const result = recommendFor(challenge({ firstTryRate: null }));
    expect(result.level).toBe("insufficient");
  });

  it("makes a low completion rate a priority, whatever the other rates", () => {
    const result = recommendFor(
      challenge({ completionRate: 0.62, firstTryRate: 0.9, retryRate: 0.1 }),
    );

    expect(result.level).toBe("priority");
    expect(result.rule).toBe("R1");
    expect(result.indicators).toEqual([
      {
        key: "completionRate",
        value: 0.62,
        comparison: "lt",
        threshold: RECOMMENDATION_THRESHOLDS.completionPriority,
      },
    ]);
    expect(result.reason).toBe(
      "Taxa de conclusão de 62%, abaixo do limiar de 70%.",
    );
    expect(result.action).toMatch(/^Priorize .* validação de respostas\./);
  });

  it("asks for reinforcement on a low first-try rate", () => {
    const result = recommendFor(challenge({ firstTryRate: 0.45 }));

    expect(result.level).toBe("reinforce");
    expect(result.rule).toBe("R2");
    expect(result.indicators.map((i) => i.key)).toEqual(["firstTryRate"]);
  });

  it("asks for reinforcement on a high retry rate, citing both rates when both match", () => {
    const result = recommendFor(
      challenge({ firstTryRate: 0.4, retryRate: 0.4 }),
    );

    expect(result.level).toBe("reinforce");
    expect(result.reason).toBe(
      "Acerto na primeira tentativa de 40%, abaixo do limiar de 50%. Pessoas com retry de 40%, no limiar ou acima de 40%.",
    );
  });

  it("calls a competence consolidated with a high first-try rate and few retries", () => {
    const result = recommendFor(
      challenge({ firstTryRate: 0.8, retryRate: 0.19 }),
    );

    expect(result.level).toBe("consolidated");
    expect(result.rule).toBe("R3");
    expect(result.indicators.map((i) => i.key)).toEqual([
      "firstTryRate",
      "retryRate",
    ]);
  });

  it("falls back to monitoring when no other rule matches", () => {
    const result = recommendFor(challenge({}));

    expect(result.level).toBe("monitor");
    expect(result.rule).toBe("R4");
    expect(result.indicators).toHaveLength(3);
  });

  it("maps each competence to its own T&D action", () => {
    const actions = (
      [
        ["F1-INSTR", "prompt"],
        ["F1-EVID", "grounding"],
        ["F1-VERIF", "verification"],
        ["F1-SUP", "supervision"],
        ["F2-CONT", "context"],
        ["F2-AMB", "ambiguity"],
        ["F2-PROT", "protocol"],
        ["F2-SUP", "supervision"],
      ] as const
    ).map(
      ([id, step]) =>
        recommendFor(challenge({ completionRate: 0.5 }, id, step)).action,
    );

    expect(actions[0]).toContain("prompt estruturado e ambiguidade");
    expect(actions[1]).toContain("evidências e seleção de contexto");
    expect(actions[2]).toContain("validação de respostas");
    expect(actions[3]).toContain("supervisão humana");
  });
});

describe("recommendTraining", () => {
  it("keeps the order of the challenges instead of ranking them", () => {
    const result = recommendTraining([
      challenge({}, "F1-INSTR", "prompt"),
      challenge({ completionRate: 0.5 }, "F1-EVID", "grounding"),
      challenge({ firstTryRate: 0.9, retryRate: 0.1 }, "F1-VERIF"),
    ]);

    expect(result.map((r) => [r.challengeId, r.level])).toEqual([
      ["F1-INSTR", "monitor"],
      ["F1-EVID", "priority"],
      ["F1-VERIF", "consolidated"],
    ]);
  });

  it("carries no field that could identify a player", () => {
    const [result] = recommendTraining([challenge({})]);
    expect(Object.keys(result).sort()).toEqual([
      "action",
      "challengeId",
      "indicators",
      "level",
      "phase",
      "reason",
      "rule",
      "step",
    ]);
  });
});
