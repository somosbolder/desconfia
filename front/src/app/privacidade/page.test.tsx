import { render, screen } from "@testing-library/react";
import * as CookieConsent from "vanilla-cookieconsent";
import PrivacyPage from "./page";

jest.mock("vanilla-cookieconsent", () => ({
  run: jest.fn(() => Promise.resolve()),
  acceptedCategory: jest.fn(() => false),
}));

describe("PrivacyPage", () => {
  it("mounts the cookie banner, which its button reopens", () => {
    render(<PrivacyPage />);

    expect(CookieConsent.run).toHaveBeenCalledTimes(1);
    expect(
      screen.getByRole("button", { name: "Mudar minhas escolhas" }),
    ).toHaveAttribute("data-cc", "show-preferencesModal");
  });

  it("lists the cookies the game sets", () => {
    render(<PrivacyPage />);
    for (const name of ["cc_cookie", "gp_distinct_id", "gp_invite"]) {
      expect(screen.getByRole("cell", { name })).toBeInTheDocument();
    }
  });
});
