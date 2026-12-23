import { render, screen, within } from "@testing-library/react";
import type { BossMetrics } from "@/lib/dashboard/types";
import { BossCards } from "./BossCards";

const BOSS: BossMetrics = {
  phase: "level_02",
  started: 15,
  insufficient: false,
  completed: 12,
  completionRate: 0.8,
  medianAttempts: 2,
  medianDurationMs: 95_000,
};

const RATE = "Vitória contra o chefe da Fase 2";
const ATTEMPTS = "Lutas por pessoa na Fase 2";
const TIME = "Tempo da luta vencida na Fase 2";

function card(name: string) {
  return within(screen.getByRole("region", { name }));
}

describe("BossCards", () => {
  it("shows the win rate, the fights per player and the time", () => {
    render(<BossCards bosses={[BOSS]} />);

    expect(card(RATE).getByText("80%")).toBeInTheDocument();
    expect(card(RATE).getByText("12 de 15 pessoas")).toBeInTheDocument();
    expect(card(ATTEMPTS).getByText("2")).toBeInTheDocument();
    expect(card(TIME).getByText("1 min 35 s")).toBeInTheDocument();
    expect(screen.queryByText(/Menos de 10 pessoas/)).toBeNull();
  });

  it("explains every card without data when the sample is small", () => {
    render(
      <BossCards
        bosses={[
          {
            phase: "level_02",
            started: 4,
            insufficient: true,
            completed: null,
            completionRate: null,
            medianAttempts: null,
            medianDurationMs: null,
          },
        ]}
      />,
    );

    for (const name of [RATE, ATTEMPTS, TIME]) {
      expect(card(name).getByText("Sem dados")).toBeInTheDocument();
      expect(
        card(name).getByText("Menos de 10 pessoas neste recorte"),
      ).toBeInTheDocument();
    }
  });
});
