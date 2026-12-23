import { render, screen } from "@testing-library/react";
import LoadingScreen from "./LoadingScreen";

describe("LoadingScreen", () => {
  it("says the game is free", () => {
    render(<LoadingScreen />);
    expect(screen.getByText("Jogo gratuito")).toBeInTheDocument();
  });
});
