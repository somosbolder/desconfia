import { fireEvent, render, screen } from "@testing-library/react";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import InstitutionShell from "./InstitutionShell";

jest.mock("next/navigation", () => ({ usePathname: jest.fn() }));
jest.mock("next-auth/react", () => ({
  signOut: jest.fn(),
  useSession: jest.fn(),
}));

const usePathnameMock = usePathname as jest.Mock;
const useSessionMock = useSession as jest.Mock;

beforeEach(() => {
  usePathnameMock.mockReturnValue("/institution");
  useSessionMock.mockReturnValue({
    status: "authenticated",
    data: {
      user: {
        role: "institution",
        institutionSlug: "empresa-exemplo",
        institutionName: "Empresa Exemplo",
      },
    },
  });
});

describe("InstitutionShell", () => {
  it("shows the DesconfIA brand, the navigation and the institution", () => {
    render(
      <InstitutionShell>
        <p>painel</p>
      </InstitutionShell>,
    );

    expect(screen.getByText("Desconf")).toBeInTheDocument();
    const nav = screen.getByRole("navigation", { name: "Painel" });
    expect(nav).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Resumo" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(
      screen.getByRole("link", { name: "Links de convite" }),
    ).toHaveAttribute("href", "/institution/links");
    expect(screen.getByRole("link", { name: "Conta" })).toHaveAttribute(
      "href",
      "/institution/conta",
    );
    expect(screen.getByRole("link", { name: "Termos de uso" })).toHaveAttribute(
      "href",
      "/termos",
    );
    expect(screen.getByText("Empresa Exemplo")).toBeInTheDocument();
    expect(screen.getByRole("main")).toHaveTextContent("painel");
  });

  it("signs out to the login", () => {
    render(
      <InstitutionShell>
        <p>painel</p>
      </InstitutionShell>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Sair" }));
    expect(signOut).toHaveBeenCalledWith({ callbackUrl: "/login" });
  });

  it("hides the navigation on the onboarding gate", () => {
    usePathnameMock.mockReturnValue("/institution/onboarding");

    render(
      <InstitutionShell>
        <p>cadastro</p>
      </InstitutionShell>,
    );

    expect(screen.queryByRole("navigation")).toBeNull();
    expect(screen.getByRole("button", { name: "Sair" })).toBeInTheDocument();
    expect(screen.getByRole("main")).toHaveTextContent("cadastro");
  });
});
