import { render } from "@testing-library/react";
import * as CookieConsent from "vanilla-cookieconsent";
import { inviteUrl } from "@/lib/inviteAttribution";
import GameLayout from "./layout";

jest.mock("vanilla-cookieconsent", () => ({
  run: jest.fn(() => Promise.resolve()),
  acceptedCategory: jest.fn(() => false),
}));

describe("GameLayout", () => {
  beforeEach(() => jest.clearAllMocks());

  it("shows the cookie banner on /game", () => {
    render(
      <GameLayout>
        <p>Jogo</p>
      </GameLayout>,
    );

    expect(CookieConsent.run).toHaveBeenCalledTimes(1);
  });

  it("is the layout an invite link opens", () => {
    const url = inviteUrl("https://desconfia.exemplo", "empresa-a", "equipe-1");

    expect(new URL(url).pathname).toBe("/game");
  });
});
