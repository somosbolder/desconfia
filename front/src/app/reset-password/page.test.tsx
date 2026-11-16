import { fireEvent, render, screen } from "@testing-library/react";
import ResetPasswordPage from "./page";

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
  window.history.replaceState({}, "", "/reset-password?token=token-do-email");
});

function fill(newPassword: string, confirmPassword = newPassword) {
  fireEvent.change(screen.getByLabelText(/^Nova senha/), {
    target: { value: newPassword },
  });
  fireEvent.change(screen.getByLabelText(/^Confirmar nova senha/), {
    target: { value: confirmPassword },
  });
  fireEvent.click(screen.getByRole("button", { name: "Salvar nova senha" }));
}

describe("ResetPasswordPage", () => {
  it("shows the invalid link view when the link has no token", () => {
    window.history.replaceState({}, "", "/reset-password");
    render(<ResetPasswordPage />);

    expect(
      screen.getByRole("heading", { name: "Link inválido" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Pedir um novo link" }),
    ).toHaveAttribute("href", "/forgot-password");
  });

  it("sends the token with the new password and confirms the change", async () => {
    fetchMock.mockResolvedValue(reply(200));
    render(<ResetPasswordPage />);

    fill("Senha-Nova-Empresa-2");

    expect(
      await screen.findByRole("heading", { name: "Senha atualizada" }),
    ).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/institution/password-reset/confirm",
      expect.objectContaining({
        body: JSON.stringify({
          token: "token-do-email",
          newPassword: "Senha-Nova-Empresa-2",
        }),
      }),
    );
  });

  it("does not submit when the passwords differ", () => {
    render(<ResetPasswordPage />);

    fill("Senha-Nova-Empresa-2", "Outra-Senha-Empresa-3");

    expect(fetchMock).not.toHaveBeenCalled();
    expect(screen.getAllByText("As senhas não coincidem.").length).toBe(2);
  });

  it("offers a new link when the back refuses a used or expired one", async () => {
    fetchMock.mockResolvedValue(reply(400, { error: "invalid_link" }));
    render(<ResetPasswordPage />);

    fill("Senha-Nova-Empresa-2");

    expect(
      await screen.findByRole("heading", { name: "Link inválido" }),
    ).toBeInTheDocument();
  });
});
