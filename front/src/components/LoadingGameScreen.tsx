"use client";

import { LayoutConfig } from "@/game/constants/LayoutConfig";
import { LoadingIndicator } from "./LoadingIndicator";

export interface LoadingGameScreenProps {
  /** 0-100. Omit to show an indeterminate sweep animation. */
  progress?: number;
}

export default function LoadingGameScreen({
  progress,
}: LoadingGameScreenProps) {
  return (
    <div
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        width: "100%",
        height: "100%",
        backgroundColor: LayoutConfig.COLORS.MAP_BG_CSS,
        overflow: "hidden",
        zIndex: 50,
      }}
    >
      <LoadingIndicator progress={progress} />
    </div>
  );
}
