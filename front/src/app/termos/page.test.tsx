import { render, screen } from "@testing-library/react";
import { INSTITUTION_TERMS_VERSION } from "@/lib/consent/institutionTerms";
import TermsOfUsePage from "./page";

describe("TermsOfUsePage", () => {
  it("shows the version the institution accepts", () => {
    render(<TermsOfUsePage />);
    const [year, month, day] = INSTITUTION_TERMS_VERSION.split("-");
    expect(
      screen.getByText(new RegExp(`Versão ${day}/${month}/${year}`)),
    ).toBeInTheDocument();
  });

  it("links to the privacy notice", () => {
    render(<TermsOfUsePage />);
    expect(
      screen.getByRole("link", {
        name: "Aviso de Privacidade e Política de Cookies",
      }),
    ).toHaveAttribute("href", "/privacidade");
  });
});
