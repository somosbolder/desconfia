import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import InstitutionLinksPage from "./page";

jest.mock("next-auth/react", () => ({
  useSession: () => ({
    data: { user: { institutionSlug: "empresa-a" } },
    status: "authenticated",
  }),
}));

const fetchMock = jest.fn();
const writeText = jest.fn();

function reply(status: number, body?: unknown) {
  return {
    status,
    ok: status >= 200 && status < 300,
    json: async () => body,
  };
}

const link = {
  id: "3f2b8c1d-4e5f-4a6b-8c7d-9e0f1a2b3c4d",
  groupName: "Equipe de vendas",
  groupSlug: "equipe-de-vendas",
  createdAt: "2026-11-20T12:00:00.000Z",
};
const url = `${window.location.origin}/game?institution=empresa-a&group=equipe-de-vendas`;

beforeEach(() => {
  fetchMock.mockReset();
  writeText.mockReset();
  global.fetch = fetchMock;
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText },
  });
});

describe("InstitutionLinksPage", () => {
  it("lists the links with the game URL of each group", async () => {
    fetchMock.mockResolvedValueOnce(reply(200, [link]));

    render(<InstitutionLinksPage />);

    expect(await screen.findByText("Equipe de vendas")).toBeInTheDocument();
    expect(screen.getByText(url)).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith("/api/institution/invite-links");
  });

  it("says when there is no link yet", async () => {
    fetchMock.mockResolvedValueOnce(reply(200, []));

    render(<InstitutionLinksPage />);

    expect(
      await screen.findByText("Nenhum link criado ainda."),
    ).toBeInTheDocument();
  });

  it("creates a link from the group name and shows it", async () => {
    fetchMock
      .mockResolvedValueOnce(reply(200, []))
      .mockResolvedValueOnce(reply(201, link));
    render(<InstitutionLinksPage />);
    await screen.findByText("Nenhum link criado ainda.");

    fireEvent.change(screen.getByLabelText(/Nome do grupo/), {
      target: { value: "Equipe de vendas" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Criar link" }));

    expect(await screen.findByText(url)).toBeInTheDocument();
    const [path, init] = fetchMock.mock.calls[1];
    expect(path).toBe("/api/institution/invite-links");
    expect(JSON.parse(init.body)).toEqual({ groupName: "Equipe de vendas" });
  });

  it("explains a group that already has a link", async () => {
    fetchMock
      .mockResolvedValueOnce(reply(200, [link]))
      .mockResolvedValueOnce(reply(409, { error: "group_exists" }));
    render(<InstitutionLinksPage />);
    await screen.findByText("Equipe de vendas");

    fireEvent.change(screen.getByLabelText(/Nome do grupo/), {
      target: { value: "Equipe de Vendas" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Criar link" }));

    expect(
      await screen.findByText("Já existe um link para esse grupo."),
    ).toBeInTheDocument();
  });

  it("caps the group name at 64 characters and counts them", async () => {
    fetchMock.mockResolvedValueOnce(reply(200, []));
    render(<InstitutionLinksPage />);
    await screen.findByText("Nenhum link criado ainda.");

    const input = screen.getByLabelText(/Nome do grupo/);
    expect(input).toHaveAttribute("maxlength", "64");
    expect(screen.getByText("0/64 caracteres")).toBeInTheDocument();

    fireEvent.change(input, { target: { value: "a".repeat(64) } });

    expect(screen.getByText("64/64 caracteres")).toBeInTheDocument();
  });

  it("explains a name the back refuses for its length", async () => {
    fetchMock
      .mockResolvedValueOnce(reply(200, []))
      .mockResolvedValueOnce(reply(400, { error: "invalid" }));
    render(<InstitutionLinksPage />);
    await screen.findByText("Nenhum link criado ainda.");

    fireEvent.change(screen.getByLabelText(/Nome do grupo/), {
      target: { value: "a".repeat(65) },
    });
    fireEvent.click(screen.getByRole("button", { name: "Criar link" }));

    expect(
      await screen.findByText("Use um nome de 1 a 64 caracteres."),
    ).toBeInTheDocument();
  });

  it("copies the link", async () => {
    fetchMock.mockResolvedValueOnce(reply(200, [link]));
    writeText.mockResolvedValue(undefined);
    render(<InstitutionLinksPage />);

    fireEvent.click(
      await screen.findByRole("button", {
        name: "Copiar o link de Equipe de vendas",
      }),
    );

    expect(await screen.findByText("Link copiado.")).toBeInTheDocument();
    expect(writeText).toHaveBeenCalledWith(url);
  });

  it("deletes a link after the confirmation", async () => {
    fetchMock
      .mockResolvedValueOnce(reply(200, [link]))
      .mockResolvedValueOnce(reply(204));
    render(<InstitutionLinksPage />);

    fireEvent.click(
      await screen.findByRole("button", {
        name: "Apagar o link de Equipe de vendas",
      }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Apagar" }));

    expect(
      await screen.findByText("Nenhum link criado ainda."),
    ).toBeInTheDocument();
    const [path, init] = fetchMock.mock.calls[1];
    expect(path).toBe(`/api/institution/invite-links/${link.id}`);
    expect(init.method).toBe("DELETE");
  });

  it("offers a retry when the list fails", async () => {
    fetchMock
      .mockResolvedValueOnce(reply(502))
      .mockResolvedValueOnce(reply(200, [link]));
    render(<InstitutionLinksPage />);

    fireEvent.click(
      await screen.findByRole("button", { name: "Tentar de novo" }),
    );

    await waitFor(() =>
      expect(screen.getByText("Equipe de vendas")).toBeInTheDocument(),
    );
  });
});
