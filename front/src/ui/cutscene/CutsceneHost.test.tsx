import { act, fireEvent, render, screen } from "@testing-library/react";

import { EventBus } from "@/shared/events/event-bus";
import { useGameUIStore } from "@/ui/state/game-ui-store";

import { CutsceneHost } from "./CutsceneHost";

const SRC = "/assets/videos/Introducao_fase_1.mp4";
const SOUND_HINT = "Clique ou aperte uma tecla para ouvir";
const VIDEO_HINT = "Clique ou aperte uma tecla para assistir";

function completions(emit: jest.SpyInstance) {
  return emit.mock.calls.filter(([event]) => event === "cutscene:complete");
}

function video() {
  return screen
    .getByTestId("cutscene")
    .querySelector("video") as HTMLVideoElement;
}

describe("CutsceneHost", () => {
  let play: jest.SpyInstance;
  let emit: jest.SpyInstance;

  beforeEach(() => {
    play = jest
      .spyOn(HTMLMediaElement.prototype, "play")
      .mockResolvedValue(undefined);
    // The prototype keeps the spy from the test before, with its calls.
    play.mockClear();
    jest.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation();
    emit = jest.spyOn(EventBus, "emit");
    useGameUIStore.getState().closeCutscene();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("renders nothing without a cutscene", () => {
    const { container } = render(<CutsceneHost />);
    expect(container).toBeEmptyDOMElement();
  });

  it("waits behind the loading screen, then plays", async () => {
    useGameUIStore.getState().openCutscene({ src: SRC, muted: false });
    render(<CutsceneHost />);

    expect(video()).toHaveAttribute("src", SRC);
    expect(play).not.toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: "Pular" })).toBeNull();

    await act(async () => useGameUIStore.getState().playCutscene());

    expect(play).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: "Pular" })).toBeInTheDocument();
  });

  it("says the game is free when the video asks for it", () => {
    useGameUIStore
      .getState()
      .openCutscene({ src: SRC, muted: false, showFreeLabel: true });
    render(<CutsceneHost />);
    expect(screen.getByText("Jogo gratuito")).toBeInTheDocument();
  });

  it("leaves the free label out of the other videos", () => {
    useGameUIStore.getState().openCutscene({ src: SRC, muted: false });
    render(<CutsceneHost />);
    expect(screen.queryByText("Jogo gratuito")).toBeNull();
  });

  it("plays muted when the game audio is muted", () => {
    useGameUIStore.getState().openCutscene({ src: SRC, muted: true });
    render(<CutsceneHost />);
    expect(video().muted).toBe(true);
  });

  it("plays at half the signal", () => {
    useGameUIStore.getState().openCutscene({ src: SRC, muted: false });
    render(<CutsceneHost />);
    expect(video().volume).toBe(0.5);
  });

  function refuseSound() {
    play.mockRejectedValueOnce(
      Object.assign(new Error("autoplay"), { name: "NotAllowedError" }),
    );
  }

  it("plays muted when the browser refuses sound, without a button", async () => {
    refuseSound();
    useGameUIStore.getState().openCutscene({ src: SRC, muted: false });
    render(<CutsceneHost />);

    await act(async () => useGameUIStore.getState().playCutscene());

    expect(play).toHaveBeenCalledTimes(2);
    expect(video().muted).toBe(true);
    expect(screen.getAllByRole("button")).toHaveLength(1);
    expect(screen.getByRole("status")).toHaveTextContent(SOUND_HINT);
  });

  it("shows no hint when the video plays with sound", async () => {
    useGameUIStore.getState().openCutscene({ src: SRC, muted: false });
    render(<CutsceneHost />);
    await act(async () => useGameUIStore.getState().playCutscene());

    expect(screen.queryByRole("status")).toBeNull();
  });

  it("asks for a gesture to start a video the browser refuses even muted", async () => {
    refuseSound();
    refuseSound();
    useGameUIStore.getState().openCutscene({ src: SRC, muted: false });
    render(<CutsceneHost />);
    await act(async () => useGameUIStore.getState().playCutscene());

    expect(screen.getByRole("status")).toHaveTextContent(VIDEO_HINT);

    await act(async () => fireEvent.click(document.body));

    expect(play).toHaveBeenCalledTimes(3);
    expect(video().muted).toBe(false);
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("brings the sound in on the first click", async () => {
    refuseSound();
    useGameUIStore.getState().openCutscene({ src: SRC, muted: false });
    render(<CutsceneHost />);
    await act(async () => useGameUIStore.getState().playCutscene());

    await act(async () => fireEvent.click(document.body));

    expect(video().muted).toBe(false);
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("brings the sound in on the first key", async () => {
    refuseSound();
    useGameUIStore.getState().openCutscene({ src: SRC, muted: false });
    render(<CutsceneHost />);
    await act(async () => useGameUIStore.getState().playCutscene());

    await act(async () => fireEvent.keyDown(window, { key: "Enter" }));

    expect(video().muted).toBe(false);
    expect(useGameUIStore.getState().cutscene).not.toBeNull();
  });

  it("keeps the video muted when the game audio is muted", async () => {
    refuseSound();
    useGameUIStore.getState().openCutscene({ src: SRC, muted: true });
    render(<CutsceneHost />);
    await act(async () => useGameUIStore.getState().playCutscene());

    expect(screen.getByRole("status")).toHaveTextContent(VIDEO_HINT);

    await act(async () => fireEvent.click(document.body));

    expect(play).toHaveBeenCalledTimes(2);
    expect(video().muted).toBe(true);
  });

  it.each([
    ["the video ends", () => fireEvent.ended(video())],
    ["the video fails to load", () => fireEvent.error(video())],
    [
      "the player clicks Pular",
      () => fireEvent.click(screen.getByRole("button", { name: "Pular" })),
    ],
    [
      "the player presses ESC",
      () => fireEvent.keyDown(window, { key: "Escape" }),
    ],
  ])("hands the game back once when %s", async (_case, finish) => {
    useGameUIStore.getState().openCutscene({ src: SRC, muted: false });
    render(<CutsceneHost />);
    await act(async () => useGameUIStore.getState().playCutscene());

    act(() => finish());

    expect(useGameUIStore.getState().cutscene).toBeNull();
    expect(completions(emit)).toHaveLength(1);
  });

  it("holds a load error until the loading screen is gone", async () => {
    useGameUIStore.getState().openCutscene({ src: SRC, muted: false });
    render(<CutsceneHost />);

    fireEvent.error(video());
    expect(completions(emit)).toHaveLength(0);

    await act(async () => useGameUIStore.getState().playCutscene());

    expect(play).not.toHaveBeenCalled();
    expect(useGameUIStore.getState().cutscene).toBeNull();
    expect(completions(emit)).toHaveLength(1);
  });

  it("skips only on a new ESC press, not on a held one", async () => {
    useGameUIStore.getState().openCutscene({ src: SRC, muted: false });
    render(<CutsceneHost />);
    await act(async () => useGameUIStore.getState().playCutscene());

    act(() => {
      fireEvent.keyDown(window, { key: "Escape", repeat: true });
    });
    expect(useGameUIStore.getState().cutscene).not.toBeNull();
    expect(completions(emit)).toHaveLength(0);

    act(() => {
      fireEvent.keyDown(window, { key: "Escape" });
    });
    expect(useGameUIStore.getState().cutscene).toBeNull();
    expect(completions(emit)).toHaveLength(1);
  });

  it("ignores ESC behind the loading screen", () => {
    useGameUIStore.getState().openCutscene({ src: SRC, muted: false });
    render(<CutsceneHost />);

    fireEvent.keyDown(window, { key: "Escape" });

    expect(useGameUIStore.getState().cutscene).not.toBeNull();
    expect(completions(emit)).toHaveLength(0);
  });

  it("keeps keys from the game while it is up", () => {
    const gameKeys = jest.fn();
    window.addEventListener("keydown", gameKeys);
    useGameUIStore.getState().openCutscene({ src: SRC, muted: false });
    render(<CutsceneHost />);

    fireEvent.keyDown(window, { key: "e" });

    expect(gameKeys).not.toHaveBeenCalled();
    window.removeEventListener("keydown", gameKeys);
  });
});
