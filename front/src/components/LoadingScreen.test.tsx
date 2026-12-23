import { render, screen } from "@testing-library/react";
import { TERMINAL_FONTS, tc } from "@/ui/terminal/terminalTokens";
import LoadingScreen from "./LoadingScreen";

describe("LoadingScreen", () => {
  it("says the game is free", () => {
    render(<LoadingScreen />);
    expect(screen.getByText("Jogo gratuito")).toBeInTheDocument();
  });

  it("writes the label in the font and the blue of the interface", () => {
    render(<LoadingScreen />);
    const { style } = screen.getByText(/^Carregando/);
    expect(style.color).toBe(tc("electric"));
    expect(style.fontFamily).toBe(TERMINAL_FONTS.sans);
  });
});
