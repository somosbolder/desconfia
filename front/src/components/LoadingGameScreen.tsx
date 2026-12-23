"use client";

import { useState } from "react";
import { LayoutConfig } from "@/game/constants/LayoutConfig";
import { FreeGameLabel } from "@/ui/panels/FreeGameLabel";
import { LoadingIndicator } from "./LoadingIndicator";
import { pickLoadingBackground } from "./loadingBackgrounds";

export interface LoadingGameScreenProps {
  /** 0-100. Omit to show an indeterminate sweep animation. */
  progress?: number;
}

export default function LoadingGameScreen({
  progress,
}: LoadingGameScreenProps) {
  // Drawn once per mount: the image holds for the whole load, and the next
  // level load mounts the screen again and draws a new one.
  const [background] = useState(() => pickLoadingBackground());

  return (
    <div
      data-testid="loading-game-screen"
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        width: "100%",
        height: "100%",
        backgroundColor: LayoutConfig.COLORS.MAP_BG_CSS,
        backgroundImage: `url("${background}")`,
        backgroundSize: "cover",
        backgroundPosition: "center",
        imageRendering: "pixelated",
        overflow: "hidden",
        zIndex: 50,
      }}
    >
      <LoadingIndicator progress={progress} />
      <FreeGameLabel />
    </div>
  );
}
