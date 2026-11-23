import { fireEvent, render, screen } from "@testing-library/react";
import ForgotPasswordPage from "./page";

const fetchMock = jest.fn();

/** jsdom has no `Response`, so the fetch mock answers with its shape. */
function reply(status: number, body: unknown = {}) {
  return { ok: status < 400, status, json: async () => body };
}

beforeEach(() => {
  fetchMock.mockReset();
  global.fetch = fetchMock as unknown as typeof fetch;
});

function submit(email: string) {
  fireEvent.change(screen.getByLabelText(/E-mail/), {
    target: { value: email },
  });
  fireEvent.click(screen.getByRole("button", { name: "Enviar link" }));
}

describe("ForgotPasswordPage", () => {
  it("asks the BFF for a link and shows the same confirmation for any e-mail", async () => {
    fetchMock.mockResolvedValue(reply(200));
    render(<ForgotPasswordPage />);

    submit("contato@empresa.exemplo");

    expect(
      await screen.findByRole("heading", { name: "Confira seu e-mail" }),
    ).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/institution/password-reset/request",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ email: "contato@empresa.exemplo" }),
      }),
    );
  });

  it("tells the user to wait when rate limited", async () => {
    fetchMock.mockResolvedValue(reply(429));
    render(<ForgotPasswordPage />);

    submit("contato@empresa.exemplo");

    expect(await screen.findByText(/Aguarde um pouco/)).toBeInTheDocument();
  });
});
