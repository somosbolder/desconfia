import { render, screen, within } from "@testing-library/react";
import { buildBenchmark, hiddenSide } from "@/lib/dashboard/fixtures";
import { RetryComparison } from "./RetryComparison";

function challengeCard(name: string) {
  return screen.getByRole("article", { name });
}

describe("RetryComparison", () => {
  it("shows both sides of a challenge with the people behind each", () => {
    render(<RetryComparison benchmark={buildBenchmark()} />);

    const card = challengeCard("Reparo de Instrução");
    const own = within(card).getByRole("region", { name: "Sua instituição" });
    expect(
      within(own).getByText(
        "Acertaram de primeira: 42%. Com retry: 55%, 22 de 40 pessoas que começaram.",
      ),
    ).toBeInTheDocument();
    expect(
      within(own).getByText(/1 tentativa: 42%, 16 pessoas/),
    ).toBeInTheDocument();
    expect(
      within(own).getByText(/4 ou mais: 11%, 4 pessoas/),
    ).toBeInTheDocument();
    expect(
      within(own).getByText("Distribuição de 38 pessoas que tentaram."),
    ).toBeInTheDocument();

    const all = within(card).getByRole("region", { name: "Todas as pessoas" });
    expect(within(all).getByText(/170 de 360 pessoas/)).toBeInTheDocument();
  });

  it("lists the filters, with the group only on the institution side", () => {
    render(
      <RetryComparison
        benchmark={buildBenchmark({
          filters: {
            from: "2026-11-01",
            to: "2026-11-30",
            group: "equipe-vendas",
            phase: "level_01",
          },
        })}
      />,
    );

    const filters = screen.getByRole("list", { name: "Filtros da comparação" });
    expect(
      within(filters).getByText(/01\/11\/2026 a 30\/11\/2026, Fase 1/),
    ).toBeInTheDocument();
    expect(
      within(filters).getByText(
        "Sua instituição: 42 pessoas, grupo equipe-vendas.",
      ),
    ).toBeInTheDocument();
    expect(
      within(filters).getByText("Geral: 380 pessoas, sem filtro de grupo."),
    ).toBeInTheDocument();
  });

  it("keeps one side when the other has too few people", () => {
    render(<RetryComparison benchmark={buildBenchmark()} />);

    const card = challengeCard("Decisão de Supervisão");
    const own = within(card).getByRole("region", { name: "Sua instituição" });
    expect(
      within(own).getByText(/Menos de 10 pessoas da sua instituição começaram/),
    ).toBeInTheDocument();
    expect(within(own).queryByRole("img")).toBeNull();
    const all = within(card).getByRole("region", { name: "Todas as pessoas" });
    expect(within(all).getByRole("img")).toBeInTheDocument();
  });

  it("hides the overall side with too few people outside the institution", () => {
    const base = buildBenchmark();
    render(
      <RetryComparison
        benchmark={{
          ...base,
          overall: { players: null, insufficient: true },
          challenges: base.challenges.map((c) => ({
            ...c,
            overall: hiddenSide(),
          })),
        }}
      />,
    );

    expect(
      screen.getByText("Geral: amostra insuficiente, sem filtro de grupo."),
    ).toBeInTheDocument();
    expect(
      screen.getAllByText(
        /Ainda não há pessoas suficientes fora da sua instituição/,
      ),
    ).toHaveLength(4);
  });

  it("warns that the Reparo de Verificação counts each excerpt as a try", () => {
    render(<RetryComparison benchmark={buildBenchmark()} />);

    expect(
      within(challengeCard("Reparo de Verificação")).getByText(/issue #410/),
    ).toBeInTheDocument();
    expect(
      within(challengeCard("Reparo de Instrução")).queryByText(/issue #410/),
    ).toBeNull();
  });

  it("explains retry without turning it into a grade", () => {
    render(<RetryComparison benchmark={buildBenchmark()} />);

    expect(screen.getByText(/O número não é nota/)).toBeInTheDocument();
    expect(
      screen.getByText(/pelo menos 10 pessoas de fora/),
    ).toBeInTheDocument();
  });
});
