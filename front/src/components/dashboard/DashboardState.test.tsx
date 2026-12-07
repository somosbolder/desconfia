import { fireEvent, render, screen } from "@testing-library/react";
import { DashboardRequestError } from "@/lib/dashboard/api";
import { DashboardState } from "./DashboardState";

function renderState(props: Partial<Parameters<typeof DashboardState>[0]>) {
  return render(
    <DashboardState loading={false} error={null} onRetry={jest.fn()} {...props}>
      <div>conteúdo</div>
    </DashboardState>,
  );
}

describe("DashboardState", () => {
  it("shows a spinner while loading", () => {
    renderState({ loading: true });
    expect(screen.getByLabelText("Carregando indicadores")).toBeInTheDocument();
    expect(screen.queryByText("conteúdo")).toBeNull();
  });

  it("prefers the skeleton when one is given", () => {
    renderState({ loading: true, skeleton: <p>esqueleto</p> });
    expect(screen.getByText("esqueleto")).toBeInTheDocument();
  });

  it("shows a friendly error with a working retry, never the raw message", () => {
    const onRetry = jest.fn();
    renderState({ error: new Error("ECONNREFUSED"), onRetry });

    expect(
      screen.getByText("Não foi possível carregar os indicadores"),
    ).toBeInTheDocument();
    expect(screen.queryByText(/ECONNREFUSED/)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("sends an expired session to the login", () => {
    renderState({ error: new DashboardRequestError(401) });
    expect(screen.getByText("Sua sessão terminou")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Tentar de novo" })).toBeNull();
  });

  it("shows the empty state before the insufficient one", () => {
    renderState({ empty: true, insufficient: true });
    expect(screen.getByText("Nenhuma partida no período")).toBeInTheDocument();
    expect(screen.queryByText("Amostra insuficiente")).toBeNull();
  });

  it("hides the content when the sample is insufficient", () => {
    renderState({ insufficient: true, minimum: 10 });
    expect(screen.getByText("Amostra insuficiente")).toBeInTheDocument();
    expect(screen.getByText(/menos de 10 jogadores/)).toBeInTheDocument();
    expect(screen.queryByText("conteúdo")).toBeNull();
  });

  it("shows the content otherwise", () => {
    renderState({});
    expect(screen.getByText("conteúdo")).toBeInTheDocument();
  });
});
