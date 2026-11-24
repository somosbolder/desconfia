import { render, screen } from "@testing-library/react";
import { FunnelChart } from "./FunnelChart";

describe("FunnelChart", () => {
  it("shows each step with its percentage, count and conversion", () => {
    render(
      <FunnelChart
        steps={[
          { label: "Início da Fase 1", value: 1, count: 40 },
          {
            label: "Reparo de Instrução",
            value: 0.5,
            count: 20,
            stepConversion: 0.5,
          },
        ]}
      />,
    );

    expect(screen.getByText("Início da Fase 1")).toBeInTheDocument();
    expect(screen.getByText("(40)")).toBeInTheDocument();
    expect(screen.getByText("100%")).toBeInTheDocument();
    expect(screen.getByText("(50% do anterior)")).toBeInTheDocument();
    expect(screen.getAllByRole("progressbar")).toHaveLength(2);
  });

  it("hides the count of a step with fewer than 10 people", () => {
    render(
      <FunnelChart
        steps={[
          { label: "Início da Fase 1", value: 1, count: 12 },
          { label: "Reparo de Instrução", value: 0, hidden: true },
        ]}
      />,
    );

    expect(screen.getByText("Reparo de Instrução")).toBeInTheDocument();
    expect(
      screen.getByText("Menos de 10 pessoas começaram. O número fica oculto."),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("progressbar")).toHaveLength(1);
  });

  it("says when there is nothing to show", () => {
    render(<FunnelChart steps={[]} />);
    expect(
      screen.getByText("Sem dados de funil para o período selecionado."),
    ).toBeInTheDocument();
  });
});
