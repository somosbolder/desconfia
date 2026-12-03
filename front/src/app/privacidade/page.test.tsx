import { render, screen } from "@testing-library/react";
import PrivacyPage from "./page";

describe("PrivacyPage", () => {
  it("keeps the button that reopens the cookie choice", () => {
    render(<PrivacyPage />);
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
