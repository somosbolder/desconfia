import { fireEvent, render, screen } from "@testing-library/react";
import RegisterPage from "./page";

const fetchMock = jest.fn();

beforeEach(() => {
  fetchMock.mockReset();
  global.fetch = fetchMock as unknown as typeof fetch;
});

function fillAndSubmit() {
  fireEvent.change(screen.getByLabelText(/Nome da instituição/), {
    target: { value: "Empresa Exemplo" },
  });
  fireEvent.change(screen.getByLabelText(/E-mail/), {
    target: { value: "contato@empresa.exemplo" },
  });
  fireEvent.change(screen.getByLabelText(/^Senha/), {
    target: { value: "Senha-Da-Empresa-1" },
  });
  fireEvent.change(screen.getByLabelText(/^Confirmar senha/), {
    target: { value: "Senha-Da-Empresa-1" },
  });
  fireEvent.click(screen.getByLabelText("Li e aceito os Termos de Uso"));
  fireEvent.click(screen.getByRole("button", { name: "Cadastrar" }));
}

describe("RegisterPage", () => {
  it("asks the institution to confirm the e-mail instead of logging in", async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({}),
    });
    render(<RegisterPage />);

    fillAndSubmit();

    expect(
      await screen.findByRole("heading", { name: "Confira seu e-mail" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/link de confirmação para contato@empresa.exemplo/),
    ).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
