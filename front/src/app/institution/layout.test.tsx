import { render, screen } from "@testing-library/react";
import type { Session } from "next-auth";
import * as CookieConsent from "vanilla-cookieconsent";

const mockAuth = jest.fn();
jest.mock("vanilla-cookieconsent", () => ({
  run: jest.fn(() => Promise.resolve()),
  acceptedCategory: jest.fn(() => false),
}));
jest.mock("next/navigation", () => ({ usePathname: () => "/institution" }));
jest.mock("@/auth", () => ({ auth: () => mockAuth() }));
jest.mock("next-auth/react", () => {
  const { createContext, useContext } = jest.requireActual("react");
  const SessionContext = createContext(null);
  return {
    SessionProvider: ({
      session,
      children,
    }: {
      session: unknown;
      children: React.ReactNode;
    }) => (
      <SessionContext.Provider value={session}>
        {children}
      </SessionContext.Provider>
    ),
    // Without a session from the server, a real provider starts as loading.
    useSession: () => {
      const session = useContext(SessionContext);
      return session
        ? { data: session, status: "authenticated" }
        : { data: null, status: "loading" };
    },
    signOut: jest.fn(),
  };
});

import InstitutionLayout from "./layout";

const session: Session = {
  user: {
    id: "user-1",
    role: "institution",
    institutionSlug: "empresa-a",
    institutionName: "Empresa A",
    termsAccepted: true,
  },
  expires: "2026-11-19T00:00:00.000Z",
} as Session;

describe("InstitutionLayout", () => {
  it("renders the panel at once with the session read on the server", async () => {
    mockAuth.mockResolvedValue(session);

    render(await InstitutionLayout({ children: <p>Conteúdo do painel</p> }));

    expect(screen.getByText("Conteúdo do painel")).toBeInTheDocument();
    expect(screen.getByText("Empresa A")).toBeInTheDocument();
    expect(screen.queryByLabelText("Carregando")).toBeNull();
  });

  it("does not show the game's cookie banner", async () => {
    mockAuth.mockResolvedValue(session);

    render(await InstitutionLayout({ children: <p>Conteúdo do painel</p> }));

    expect(CookieConsent.run).not.toHaveBeenCalled();
    expect(screen.queryByText("Antes de jogar")).toBeNull();
  });
});
