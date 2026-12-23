"use client";

import { Box, Link, Typography } from "@mui/material";
import { useCallback, useEffect, useRef, useState } from "react";
import { GAME_UI_TOKENS, UI_LAYERS } from "@/ui/theme/tokens";
import {
  CREDITS_BACKGROUND_SRC,
  CREDITS_BODY_FONT,
  CREDITS_BODY_SIZE,
  CREDITS_COLUMN_WIDTH,
  CREDITS_HEADING_SIZE,
  CREDITS_LICENSE_SIZE,
  CREDITS_TITLE_FONT,
  CREDITS_TITLE_SIZE,
  ENTRY_GAP,
  SCROLL_LEAD_IN_MS,
  SCROLL_SPEED_PX_PER_SEC,
  SECTION_GAP,
} from "./constants";
import {
  CREDITS_CLOSE_HINT,
  CREDITS_SECTIONS,
  CREDITS_TITLE,
} from "./creditsData";

export type CreditsScreenProps = {
  onClose: () => void;
};

/**
 * Full-screen credits crawl: renders every credited person and asset in one
 * tall column and scrolls it continuously upward, like movie end credits,
 * until it clears the top of the screen. Click anywhere (other than a link)
 * to pause or resume the crawl. ESC closes the screen at any time.
 */
export function CreditsScreen({ onClose }: CreditsScreenProps) {
  const contentRef = useRef<HTMLDivElement | null>(null);
  const [distance, setDistance] = useState(0);
  const [durationMs, setDurationMs] = useState(0);
  const [started, setStarted] = useState(false);
  const [paused, setPaused] = useState(false);
  const [offset, setOffset] = useState(0);
  const elapsedRef = useRef(0);
  const finishedRef = useRef(false);

  const finish = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    onClose();
  }, [onClose]);

  useEffect(() => {
    const measure = () => {
      const contentHeight = contentRef.current?.scrollHeight ?? 0;
      const viewportHeight = window.innerHeight;
      const total = viewportHeight + contentHeight;
      setDistance(total);
      setDurationMs((total / SCROLL_SPEED_PX_PER_SEC) * 1000);
    };
    requestAnimationFrame(() => requestAnimationFrame(measure));
  }, []);

  useEffect(() => {
    if (distance <= 0) return;
    const timer = window.setTimeout(() => setStarted(true), SCROLL_LEAD_IN_MS);
    return () => window.clearTimeout(timer);
  }, [distance]);

  useEffect(() => {
    if (!started || paused || distance <= 0 || durationMs <= 0) return;
    let rafId: number;
    const startTime = performance.now() - elapsedRef.current;
    const tick = () => {
      const elapsed = performance.now() - startTime;
      elapsedRef.current = elapsed;
      const clamped = Math.min(elapsed, durationMs);
      setOffset((clamped / durationMs) * distance);
      if (clamped >= durationMs) {
        finish();
        return;
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [started, paused, distance, durationMs, finish]);

  // Capture phase, like the pause menu's keys: ESC closes here and never
  // reaches the overlay, which would otherwise open the pause menu.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      e.stopPropagation();
      finish();
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [finish]);

  return (
    <Box
      onClick={() => setPaused((prev) => !prev)}
      role="button"
      tabIndex={0}
      aria-label={CREDITS_CLOSE_HINT}
      sx={{
        position: "absolute",
        inset: 0,
        overflow: "hidden",
        cursor: "pointer",
        pointerEvents: "auto",
        zIndex: UI_LAYERS.PANEL,
        background: `linear-gradient(rgba(31, 20, 10, 0.55), rgba(31, 20, 10, 0.85)), #252726 url('${CREDITS_BACKGROUND_SRC}') center / cover no-repeat`,
      }}
    >
      <Box
        aria-hidden
        sx={{
          position: "absolute",
          top: "24px",
          left: "24px",
          bgcolor: "#000000",
          border: `2px solid ${GAME_UI_TOKENS.colors.accentGold}`,
          borderRadius: "8px",
          px: "16px",
          py: "12px",
          fontFamily: CREDITS_BODY_FONT,
          fontSize: "10px",
          color: GAME_UI_TOKENS.colors.textPrimary,
          pointerEvents: "none",
        }}
      >
        {CREDITS_CLOSE_HINT}
      </Box>

      <Box
        ref={contentRef}
        sx={{
          position: "absolute",
          top: "100%",
          left: "50%",
          width: `min(${CREDITS_COLUMN_WIDTH}px, calc(100% - 48px))`,
          transform: `translate(-50%, ${started ? -offset : 0}px)`,
          willChange: "transform",
          textAlign: "center",
        }}
      >
        <Typography
          component="h1"
          sx={{
            m: 0,
            mb: "64px",
            fontFamily: CREDITS_TITLE_FONT,
            fontSize: CREDITS_TITLE_SIZE,
            color: GAME_UI_TOKENS.colors.accentGold,
            textShadow: "2px 2px 0 #2A1C10",
          }}
        >
          {CREDITS_TITLE}
        </Typography>

        {CREDITS_SECTIONS.map((section) => (
          <Box
            key={section.heading}
            component="section"
            sx={{ mb: `${SECTION_GAP}px` }}
          >
            <Typography
              component="h2"
              sx={{
                m: 0,
                mb: "20px",
                fontFamily: CREDITS_TITLE_FONT,
                fontWeight: 400,
                fontSize: CREDITS_HEADING_SIZE,
                letterSpacing: "0.04em",
                textTransform: "uppercase",
                color: GAME_UI_TOKENS.colors.accentGold,
              }}
            >
              {section.heading}
            </Typography>
            <Box
              sx={{
                display: "flex",
                flexDirection: "column",
                gap: `${ENTRY_GAP}px`,
              }}
            >
              {section.entries.map((entry) => (
                <Box key={`${section.heading}-${entry.name}`}>
                  <Typography
                    sx={{
                      fontFamily: CREDITS_BODY_FONT,
                      fontSize: CREDITS_BODY_SIZE,
                      color: GAME_UI_TOKENS.colors.textPrimary,
                      lineHeight: 1.4,
                    }}
                  >
                    {entry.name}
                  </Typography>
                  {(entry.url || entry.license) && (
                    <Typography
                      sx={{
                        fontFamily: CREDITS_BODY_FONT,
                        fontSize: CREDITS_LICENSE_SIZE,
                        color: GAME_UI_TOKENS.colors.textSecondary,
                        lineHeight: 1.4,
                      }}
                    >
                      {entry.url && (
                        <Link
                          href={entry.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          onKeyDown={(e) => e.stopPropagation()}
                          sx={{
                            color: "inherit",
                            textDecoration: "underline",
                            "&:hover": {
                              color: GAME_UI_TOKENS.colors.accentGoldHover,
                            },
                          }}
                        >
                          {entry.url}
                        </Link>
                      )}
                      {entry.url && entry.license && " — "}
                      {entry.license}
                    </Typography>
                  )}
                </Box>
              ))}
            </Box>
          </Box>
        ))}
      </Box>
    </Box>
  );
}
