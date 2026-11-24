import {
  formatCount,
  formatDecimal,
  formatDuration,
  formatRate,
  phaseLabel,
} from "./format";

describe("dashboard format", () => {
  it("formats counts and decimals in pt-BR", () => {
    expect(formatCount(1234)).toBe("1.234");
    expect(formatDecimal(1.66)).toBe("1,7");
    expect(formatDecimal(null)).toBe("Sem dados");
  });

  it("formats a fraction as a whole percentage", () => {
    expect(formatRate(0.756)).toBe("76%");
    expect(formatRate(0)).toBe("0%");
    expect(formatRate(null)).toBe("Sem dados");
  });

  it("formats durations", () => {
    expect(formatDuration(45_000)).toBe("45 s");
    expect(formatDuration(240_000)).toBe("4 min");
    expect(formatDuration(252_000)).toBe("4 min 12 s");
    expect(formatDuration(3_900_000)).toBe("1 h 05 min");
    expect(formatDuration(null)).toBe("Sem dados");
  });

  it("names a level as a phase", () => {
    expect(phaseLabel("level_01")).toBe("Fase 1");
    expect(phaseLabel("level_12")).toBe("Fase 12");
    expect(phaseLabel("bonus")).toBe("bonus");
  });
});
