import { fireEvent, render, screen } from "@testing-library/react";
import RegisterPage from "./page";

jest.mock("next-auth/react", () => ({
  getProviders: jest.fn().mockResolvedValue(null),
  signIn: jest.fn(),
}));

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
    expect(screen.queryByText(/a Bolder libera o acesso/)).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("says the Bolder releases the account when the approval mode is on", async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ registered: true, approvalRequired: true }),
    });
    render(<RegisterPage />);

    fillAndSubmit();

    expect(
      await screen.findByText(/a Bolder libera o acesso ao painel/),
    ).toBeInTheDocument();
  });

  it("says the e-mail cannot be used when it already has an account", async () => {
    fetchMock.mockResolvedValue({
      ok: false,
      status: 409,
      json: async () => ({ error: "email_unavailable" }),
    });
    render(<RegisterPage />);

    fillAndSubmit();

    expect(
      await screen.findByText(
        "Não foi possível concluir o cadastro com este e-mail.",
      ),
    ).toBeInTheDocument();
  });
});
