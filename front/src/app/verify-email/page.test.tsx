import { fireEvent, render, screen } from "@testing-library/react";
import VerifyEmailPage from "./page";

const fetchMock = jest.fn();

/** jsdom has no `Response`, so the fetch mock answers with its shape. */
function reply(status: number, body: unknown = {}) {
  return { ok: status < 400, status, json: async () => body };
}

jest.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(window.location.search),
}));

beforeEach(() => {
  fetchMock.mockReset();
  global.fetch = fetchMock as unknown as typeof fetch;
  window.history.replaceState({}, "", "/verify-email?token=token-do-email");
});

describe("VerifyEmailPage", () => {
  it("confirms the e-mail with the token from the link", async () => {
    fetchMock.mockResolvedValue(reply(200, { verified: true }));
    render(<VerifyEmailPage />);

    expect(
      await screen.findByRole("heading", { name: "E-mail confirmado" }),
    ).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/institution/email-verification/confirm",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ token: "token-do-email" }),
      }),
    );
    expect(
      screen.getByRole("link", { name: "Ir para o login" }),
    ).toHaveAttribute("href", "/login");
  });

  it("says the Bolder still has to release the account", async () => {
    fetchMock.mockResolvedValue(
      reply(200, { verified: true, approvalRequired: true }),
    );
    render(<VerifyEmailPage />);

    expect(
      await screen.findByText(/a Bolder libera o acesso da instituição/),
    ).toBeInTheDocument();
    expect(screen.queryByText(/já pode entrar no painel/)).toBeNull();
  });

  it("offers a new link when the link is used or expired", async () => {
    fetchMock.mockResolvedValueOnce(reply(400, { error: "invalid_link" }));
    render(<VerifyEmailPage />);

    expect(
      await screen.findByRole("heading", { name: "Link inválido" }),
    ).toBeInTheDocument();

    fetchMock.mockResolvedValueOnce(reply(200, { requested: true }));
    fireEvent.change(screen.getByLabelText(/E-mail/), {
      target: { value: "contato@empresa.exemplo" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Reenviar e-mail de confirmação" }),
    );

    expect(
      await screen.findByText(/enviamos um novo link/),
    ).toBeInTheDocument();
    expect(fetchMock).toHaveBeenLastCalledWith(
      "/api/institution/email-verification/request",
      expect.objectContaining({
        body: JSON.stringify({ email: "contato@empresa.exemplo" }),
      }),
    );
  });

  it("shows the invalid link view without calling the back when there is no token", () => {
    window.history.replaceState({}, "", "/verify-email");
    render(<VerifyEmailPage />);

    expect(
      screen.getByRole("heading", { name: "Link inválido" }),
    ).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("tells a back failure apart from a bad link", async () => {
    fetchMock.mockResolvedValue(reply(502, { error: "unavailable" }));
    render(<VerifyEmailPage />);

    expect(
      await screen.findByText(/Não foi possível confirmar o e-mail agora/),
    ).toBeInTheDocument();
  });
});
