"use client";

import { useEffect, useState } from "react";
import { LayoutConfig } from "@/game/constants/LayoutConfig";
import { FreeGameLabel } from "@/ui/panels/FreeGameLabel";
import { TERMINAL_FONTS, tc } from "@/ui/terminal/terminalTokens";

const DOTS = "...";

export default function LoadingScreen() {
  const [dots, setDots] = useState("");

  useEffect(() => {
    const interval = setInterval(() => {
      setDots((prev) => (prev.length >= DOTS.length ? "" : `${prev}.`));
    }, 500);
    return () => clearInterval(interval);
  }, []);

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: LayoutConfig.COLORS.MAP_BG_CSS,
      }}
    >
      <div
        style={{
          color: tc("electric"),
          fontFamily: TERMINAL_FONTS.sans,
          fontWeight: 600,
          fontSize: LayoutConfig.FONTS.SIZES.TITLE_LARGE,
        }}
        aria-live="polite"
        aria-busy="true"
      >
        Carregando{dots}
        {/* The dots to come hold their place, so the text does not move. */}
        <span style={{ visibility: "hidden" }}>{DOTS.slice(dots.length)}</span>
      </div>
      <FreeGameLabel />
    </div>
  );
}
