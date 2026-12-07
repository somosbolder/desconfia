import { fireEvent, render, screen } from "@testing-library/react";

import { AudioManager } from "@/game/audio/AudioManager";
import { AudioAccessibilityService } from "@/lib/audio/AudioAccessibilityService";

import { AudioSettings } from "./AudioSettings";

jest.mock("@/game/audio/AudioManager", () => ({
  AudioManager: {
    getSettings: jest.fn(() => ({ musicVolume: 0.7, sfxVolume: 0.8 })),
    setMusicVolume: jest.fn(),
    setSfxVolume: jest.fn(),
  },
}));

jest.mock("@/lib/audio/AudioAccessibilityService", () => ({
  AudioAccessibilityService: {
    getVolume: jest.fn(() => 0.6),
    setVolume: jest.fn(),
  },
}));

function slider(name: string) {
  return screen.getByRole("slider", { name });
}

describe("AudioSettings", () => {
  beforeEach(() => jest.clearAllMocks());

  it("starts from the saved volumes", () => {
    render(<AudioSettings />);
    expect(slider("Música")).toHaveValue("70");
    expect(slider("Efeitos")).toHaveValue("80");
    expect(slider("Narração")).toHaveValue("60");
  });

  it("sets each channel's volume", () => {
    render(<AudioSettings />);
    fireEvent.change(slider("Música"), { target: { value: 40 } });
    fireEvent.change(slider("Efeitos"), { target: { value: 20 } });
    fireEvent.change(slider("Narração"), { target: { value: 10 } });
    expect(AudioManager.setMusicVolume).toHaveBeenLastCalledWith(0.4);
    expect(AudioManager.setSfxVolume).toHaveBeenLastCalledWith(0.2);
    expect(AudioAccessibilityService.setVolume).toHaveBeenLastCalledWith(0.1);
  });

  it("mutes a channel and brings its volume back", () => {
    render(<AudioSettings />);
    fireEvent.click(screen.getByRole("button", { name: "Silenciar Música" }));
    expect(AudioManager.setMusicVolume).toHaveBeenLastCalledWith(0);
    expect(slider("Música")).toHaveValue("0");

    const unmute = screen.getByRole("button", { name: "Ativar Música" });
    expect(unmute).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(unmute);
    expect(AudioManager.setMusicVolume).toHaveBeenLastCalledWith(0.7);
    expect(slider("Música")).toHaveValue("70");
  });

  it("unmutes to half volume a channel that was at 0", () => {
    render(<AudioSettings />);
    fireEvent.change(slider("Efeitos"), { target: { value: 0 } });
    fireEvent.click(screen.getByRole("button", { name: "Silenciar Efeitos" }));
    fireEvent.click(screen.getByRole("button", { name: "Ativar Efeitos" }));
    expect(AudioManager.setSfxVolume).toHaveBeenLastCalledWith(0.5);
  });

  it("unmutes when the slider moves", () => {
    render(<AudioSettings />);
    fireEvent.click(screen.getByRole("button", { name: "Silenciar Narração" }));
    fireEvent.change(slider("Narração"), { target: { value: 30 } });
    expect(
      screen.getByRole("button", { name: "Silenciar Narração" }),
    ).toBeInTheDocument();
    expect(AudioAccessibilityService.setVolume).toHaveBeenLastCalledWith(0.3);
  });
});
