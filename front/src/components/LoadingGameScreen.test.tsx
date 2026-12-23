import { cleanup, render, screen } from "@testing-library/react";
import LoadingGameScreen from "./LoadingGameScreen";
import { LOADING_BACKGROUNDS } from "./loadingBackgrounds";

afterEach(() => {
  cleanup();
  jest.restoreAllMocks();
});

const backgroundImage = () =>
  screen.getByTestId("loading-game-screen").style.backgroundImage;

describe("LoadingGameScreen", () => {
  it("shows the image drawn at random as background", () => {
    jest.spyOn(Math, "random").mockReturnValue(0.5);
    render(<LoadingGameScreen />);
    expect(backgroundImage()).toContain(LOADING_BACKGROUNDS[1]);
  });

  it("says the game is free", () => {
    render(<LoadingGameScreen />);
    expect(screen.getByText("Jogo gratuito")).toBeInTheDocument();
  });

  it("keeps the same image while the progress changes", () => {
    const random = jest.spyOn(Math, "random").mockReturnValue(0);
    const { rerender } = render(<LoadingGameScreen progress={10} />);
    random.mockReturnValue(0.999);
    rerender(<LoadingGameScreen progress={80} />);
    expect(backgroundImage()).toContain(LOADING_BACKGROUNDS[0]);
  });

  it("draws again on a new mount", () => {
    jest.spyOn(Math, "random").mockReturnValue(0);
    const { unmount } = render(<LoadingGameScreen />);
    unmount();
    jest.spyOn(Math, "random").mockReturnValue(0.999);
    render(<LoadingGameScreen />);
    expect(backgroundImage()).toContain(
      LOADING_BACKGROUNDS[LOADING_BACKGROUNDS.length - 1],
    );
  });
});
