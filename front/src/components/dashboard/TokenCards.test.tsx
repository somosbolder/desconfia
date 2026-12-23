import { render, screen, within } from "@testing-library/react";
import { TokenCards } from "./TokenCards";

function card(name: string) {
  return within(screen.getByRole("region", { name }));
}

describe("TokenCards", () => {
  it("shows the average collected and who turned the terminal on", () => {
    render(
      <TokenCards
        tokens={[
          {
            phase: "level_02",
            collectors: 20,
            avgCollected: 2.5,
            spenders: 14,
          },
        ]}
      />,
    );

    const collected = card("Tokens coletados na Fase 2");
    expect(collected.getByText("2,5")).toBeInTheDocument();
    expect(collected.getByText("20 pessoas")).toBeInTheDocument();
    expect(
      card("Terminal de Supervisão ligado na Fase 2").getByText("14"),
    ).toBeInTheDocument();
  });

  it("hides the average of a small sample and keeps the count", () => {
    render(
      <TokenCards
        tokens={[
          {
            phase: "level_02",
            collectors: 4,
            avgCollected: null,
            spenders: 12,
          },
        ]}
      />,
    );

    const collected = card("Tokens coletados na Fase 2");
    expect(collected.getByText("Sem dados")).toBeInTheDocument();
    expect(
      collected.getByText("Menos de 10 pessoas neste recorte"),
    ).toBeInTheDocument();
    expect(
      card("Terminal de Supervisão ligado na Fase 2").getByText("12"),
    ).toBeInTheDocument();
  });
});
