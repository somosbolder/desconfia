import { render, screen, within } from "@testing-library/react";
import { buildMetrics, buildTwoPhaseMetrics } from "@/lib/dashboard/fixtures";
import type { ChallengeMetrics } from "@/lib/dashboard/types";
import { ChallengeTable } from "./ChallengeTable";

function hidden(base: ChallengeMetrics): ChallengeMetrics {
  return {
    ...base,
    started: 4,
    insufficient: true,
    completed: null,
    completionRate: null,
    playersWithRetry: null,
    retryRate: null,
    totalRetries: null,
    avgAttempts: null,
    medianAttempts: null,
    firstTryRate: null,
    medianDurationMs: null,
  };
}

describe("ChallengeTable", () => {
  it("shows the numbers of a challenge with enough players", () => {
    const { challenges } = buildMetrics();
    render(<ChallengeTable challenges={challenges} />);

    const row = screen.getByRole("row", { name: /Reparo de Instrução/ });
    expect(within(row).getByText("40")).toBeInTheDocument();
    expect(within(row).getByText("9")).toBeInTheDocument();
  });

  it("hides the numbers of a challenge with fewer than 10 players", () => {
    const [first, ...rest] = buildMetrics().challenges;
    render(<ChallengeTable challenges={[hidden(first), ...rest]} />);

    const name = first.id === "F1-SUP" ? /Decisão de Supervisão/ : first.id;
    const row = screen.getByRole("row", { name });
    expect(within(row).getByText("4")).toBeInTheDocument();
    expect(
      within(row).getByText(
        "Menos de 10 pessoas começaram. Os números ficam ocultos.",
      ),
    ).toBeInTheDocument();
  });

  it("names the phase of each row, in funnel order, with two phases", () => {
    render(<ChallengeTable challenges={buildTwoPhaseMetrics().challenges} />);

    expect(
      screen.getAllByRole("rowheader").map((row) => row.textContent),
    ).toEqual([
      "Reparo de InstruçãoFase 1, F1-INSTR",
      "Reparo de EvidênciasFase 1, F1-EVID",
      "Reparo de VerificaçãoFase 1, F1-VERIF",
      "Decisão de SupervisãoFase 1, F1-SUP",
      "Reparo de ContextoFase 2, F2-CONT",
      "Reparo de ClarezaFase 2, F2-AMB",
      "Reparo de ProtocoloFase 2, F2-PROT",
      "Decisão de SupervisãoFase 2, F2-SUP",
    ]);
  });
});
