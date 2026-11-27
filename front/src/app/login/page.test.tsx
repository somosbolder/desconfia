import { fireEvent, render, screen } from "@testing-library/react";
import { signIn } from "next-auth/react";
import LoginPage from "./page";

jest.mock("next-auth/react", () => ({
  signIn: jest.fn(),
  getProviders: jest.fn().mockResolvedValue(null),
}));
jest.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(window.location.search),
}));
jest.mock("@/lib/hardNavigate", () => ({ hardNavigate: jest.fn() }));

const signInMock = signIn as jest.Mock;
const fetchMock = jest.fn();

beforeEach(() => {
  window.history.replaceState({}, "", "/login");
  signInMock.mockReset();
  fetchMock.mockReset();
  global.fetch = fetchMock as unknown as typeof fetch;
});

function submit() {
  fireEvent.change(screen.getByLabelText(/E-mail/), {
    target: { value: "contato@empresa.exemplo" },
  });
  fireEvent.change(screen.getByLabelText(/Senha/), {
    target: { value: "Senha-Da-Empresa-1" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Entrar" }));
}

describe("LoginPage", () => {
  it("offers to resend the confirmation when the e-mail is not confirmed", async () => {
    signInMock.mockResolvedValue({
      ok: false,
      error: "CredentialsSignin",
      code: "email_not_verified",
    });
    render(<LoginPage />);

    submit();

    expect(
      await screen.findByText(/Confirme o e-mail antes de entrar/),
    ).toBeInTheDocument();
    expect(screen.queryByText("E-mail ou senha inválidos.")).toBeNull();

    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({}),
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Reenviar e-mail de confirmação" }),
    );

    expect(
      await screen.findByText(/enviamos um novo link/),
    ).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/institution/email-verification/request",
      expect.objectContaining({
        body: JSON.stringify({ email: "contato@empresa.exemplo" }),
      }),
    );
  });

  it("shows the generic error for a wrong password", async () => {
    signInMock.mockResolvedValue({
      ok: false,
      error: "CredentialsSignin",
      code: "credentials",
    });
    render(<LoginPage />);

    submit();

    expect(
      await screen.findByText("E-mail ou senha inválidos."),
    ).toBeInTheDocument();
    expect(screen.queryByText(/Confirme o e-mail/)).toBeNull();
  });

  it.each([
    ["unavailable", "Serviço indisponível, tente de novo em instantes."],
    ["too_many_requests", "Muitas tentativas, aguarde alguns minutos."],
    [
      "account_pending_approval",
      "A conta aguarda a liberação da Bolder. Você recebe um e-mail quando o acesso ao painel for liberado.",
    ],
  ])("shows its own message for the %s code", async (code, message) => {
    signInMock.mockResolvedValue({
      ok: false,
      error: "CredentialsSignin",
      code,
    });
    render(<LoginPage />);

    submit();

    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(screen.queryByText("E-mail ou senha inválidos.")).toBeNull();
  });

  it("explains a Google login refused because the e-mail belongs to a player", () => {
    window.history.replaceState({}, "", "/login?error=email_in_use");
    render(<LoginPage />);

    expect(
      screen.getByText(/já é usado por outro tipo de conta/),
    ).toBeInTheDocument();
  });

  it("explains a Google login refused because the account waits for release", () => {
    window.history.replaceState(
      {},
      "",
      "/login?error=account_pending_approval",
    );
    render(<LoginPage />);

    expect(
      screen.getByText(/A conta aguarda a liberação da Bolder/),
    ).toBeInTheDocument();
  });

  it("shows a generic message for any other refused Google login", () => {
    window.history.replaceState({}, "", "/login?error=AccessDenied");
    render(<LoginPage />);

    expect(
      screen.getByText(
        "Não foi possível entrar com o Google. Tente novamente.",
      ),
    ).toBeInTheDocument();
  });
});
