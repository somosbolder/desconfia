import { render, screen } from "@testing-library/react";
import { RateCard } from "./RateCard";

describe("RateCard", () => {
  it("shows the rate with its numerator and denominator", () => {
    render(
      <RateCard
        title="Conclusão"
        rate={0.756}
        numerator={31}
        denominator={41}
      />,
    );
    expect(screen.getByText("76%")).toBeInTheDocument();
    expect(screen.getByText("31 de 41 pessoas")).toBeInTheDocument();
  });

  it("shows only the numerator when there is no denominator", () => {
    render(<RateCard title="Retry" rate={0.5} numerator={1200} />);
    expect(screen.getByText("1.200 pessoas")).toBeInTheDocument();
  });

  it("shows no data instead of 0% for a null rate", () => {
    render(
      <RateCard
        title="Conclusão"
        rate={null}
        numerator={0}
        denominator={0}
        description="Linha do cálculo."
      />,
    );
    expect(screen.getByText("Sem dados")).toBeInTheDocument();
    expect(screen.queryByText("0%")).toBeNull();
    expect(screen.getByText("Linha do cálculo.")).toBeInTheDocument();
  });

  it("says the sample is too small instead of showing numbers", () => {
    render(
      <RateCard
        title="Conclusão"
        rate={null}
        numerator={null}
        denominator={4}
        insufficient
      />,
    );
    expect(screen.getByText("Sem dados")).toBeInTheDocument();
    expect(
      screen.getByText("Menos de 10 pessoas neste recorte"),
    ).toBeInTheDocument();
  });
});
