import { AUTO, Game, Scale, type Types } from "phaser";
import { LayoutConfig } from "./constants/LayoutConfig";
import { Game as MainGame } from "./scenes/Game";
import { LevelCinematic } from "./scenes/LevelCinematic";
import { UIScene } from "./scenes/UIScene";

// Find out more information about the Game Config at:
// https://docs.phaser.io/api-documentation/typedef/types-core#gameconfig
const baseConfig: Types.Core.GameConfig = {
  type: AUTO,
  width: LayoutConfig.GAME.WIDTH,
  height: LayoutConfig.GAME.HEIGHT,
  parent: "game-container",
  backgroundColor: "#000000",
  pixelArt: true,
  physics: {
    default: "arcade",
    arcade: {
      debug: false,
      tileBias: 64, // Prevents "tunneling" (passing through tiles) at high speeds
    },
  },
  scale: {
    mode: Scale.FIT,
    autoCenter: Scale.CENTER_BOTH,
  },
  // Phaser's LightsManager defaults to 10 and silently drops the
  // farthest-from-camera lights beyond that cap. Raised to leave headroom
  // for levels with many light sources.
  // preserveDrawingBuffer keeps the WebGL frame readable after it draws,
  // so the PostHog session replay records the canvas instead of black.
  render: { maxLights: 32, preserveDrawingBuffer: true },
};

const StartGame = (parent: string, userId: string) => {
  const game = new Game({
    ...baseConfig,
    parent,
    scene: [LevelCinematic, MainGame, UIScene],
  });
  if (userId) {
    game.registry.set("userId", userId);
  }
  return game;
};

export default StartGame;
