import { fireEvent, render, screen } from "@testing-library/react";
import * as CookieConsent from "vanilla-cookieconsent";
import PrivacyPage from "./page";

jest.mock("vanilla-cookieconsent", () => ({
  run: jest.fn(() => Promise.resolve()),
  acceptedCategory: jest.fn(() => false),
  showPreferences: jest.fn(),
}));

describe("PrivacyPage", () => {
  it("mounts the cookie banner, which its button reopens", () => {
    render(<PrivacyPage />);

    expect(CookieConsent.run).toHaveBeenCalledTimes(1);
    const button = screen.getByRole("button", {
      name: "Mudar minhas escolhas",
    });
    expect(button).toHaveAttribute("aria-haspopup", "dialog");

    fireEvent.click(button);

    expect(CookieConsent.showPreferences).toHaveBeenCalledTimes(1);
  });

  it("lists the cookies the game sets", () => {
    render(<PrivacyPage />);
    for (const name of ["cc_cookie", "gp_distinct_id", "gp_invite"]) {
      expect(screen.getByRole("cell", { name })).toBeInTheDocument();
    }
  });
});
