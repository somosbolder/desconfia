import { render, screen, within } from "@testing-library/react";
import { buildMetrics } from "@/lib/dashboard/fixtures";
import { RecommendationList } from "./RecommendationList";

describe("RecommendationList", () => {
  it("shows the level, the action and the indicator behind it", () => {
    render(
      <RecommendationList recommendations={buildMetrics().recommendations} />,
    );

    const card = screen.getByRole("listitem", { name: "Reparo de Instrução" });
    expect(within(card).getByText("Reforço")).toBeInTheDocument();
    expect(
      within(card).getByText(/^Reforce prompt estruturado/),
    ).toBeInTheDocument();
    expect(
      within(card).getByText(
        "Indicador: Pessoas com retry de 45%, no limiar ou acima de 40%.",
      ),
    ).toBeInTheDocument();
  });

  it("shows insufficient data instead of a classification", () => {
    render(
      <RecommendationList recommendations={buildMetrics().recommendations} />,
    );

    const card = screen.getByRole("listitem", {
      name: "Decisão de Supervisão",
    });
    expect(within(card).getByText("Dados insuficientes")).toBeInTheDocument();
    expect(within(card).queryByText(/^Indicador:/)).toBeNull();
  });

  it("keeps the order it gets", () => {
    const [instr, sup] = buildMetrics().recommendations;
    render(<RecommendationList recommendations={[sup, instr]} />);

    expect(
      screen.getAllByRole("listitem").map((item) => item.ariaLabel),
    ).toEqual(["Decisão de Supervisão", "Reparo de Instrução"]);
  });

  it("names the phase when there is more than one", () => {
    const [instr] = buildMetrics().recommendations;
    render(
      <RecommendationList
        recommendations={[instr, { ...instr, phase: "level_02" }]}
      />,
    );

    expect(
      screen.getByRole("listitem", { name: "Reparo de Instrução, Fase 2" }),
    ).toBeInTheDocument();
  });

  it("says when there is nothing to recommend", () => {
    render(<RecommendationList recommendations={[]} />);
    expect(
      screen.getByText("Nenhuma recomendação para o período selecionado."),
    ).toBeInTheDocument();
  });
});
