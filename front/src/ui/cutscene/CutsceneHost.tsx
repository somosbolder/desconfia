"use client";

import { Box, styled, Typography } from "@mui/material";
import { useCallback, useEffect, useRef, useState } from "react";

import { EventBus } from "@/shared/events/event-bus";
import { FreeGameLabel } from "@/ui/panels/FreeGameLabel";
import { RepairButton } from "@/ui/repairs/primitives";
import { labelXs } from "@/ui/repairs/repairTokens";
import { useGameUIStore } from "@/ui/state/game-ui-store";

const SKIP = "Pular";
// The video's mix is about -16 LUFS, louder than the game's music, so it
// plays at half the signal, -6 dB.
const VOLUME = 0.5;
const HINTS = {
  sound: "Clique ou aperte uma tecla para ouvir",
  video: "Clique ou aperte uma tecla para assistir",
} as const;

/** What the browser held back until the player's first gesture. */
type Held = keyof typeof HINTS;

const Video = styled("video")({
  width: "100%",
  height: "100%",
  objectFit: "contain",
  backgroundColor: "#000",
});

/**
 * The full-screen video the Game scene shows before the level. It mounts
 * behind the loading screen, so it buffers while the level loads, and plays
 * once the game says the screen is gone.
 */
export function CutsceneHost() {
  const cutscene = useGameUIStore((s) => s.cutscene);
  if (!cutscene) return null;
  return (
    <CutscenePlayer
      key={cutscene.src}
      src={cutscene.src}
      muted={cutscene.muted}
      playing={cutscene.playing}
      showFreeLabel={cutscene.showFreeLabel ?? false}
    />
  );
}

function CutscenePlayer({
  src,
  muted,
  playing,
  showFreeLabel,
}: {
  src: string;
  muted: boolean;
  playing: boolean;
  showFreeLabel: boolean;
}) {
  const closeCutscene = useGameUIStore((s) => s.closeCutscene);
  const videoRef = useRef<HTMLVideoElement>(null);
  const finishedRef = useRef(false);
  // The video failed behind the loading screen. The game gets it back once
  // the screen is gone, so nothing starts unseen.
  const failedRef = useRef(false);
  // The browser refused to start the video with sound before a click or a
  // key press. It plays muted, and the player's first gesture brings the
  // sound in. A hint says so.
  const awaitingGestureRef = useRef(false);
  const [held, setHeld] = useState<Held | null>(null);

  // The end, a skip and a load error all hand the game back, once.
  const finish = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    videoRef.current?.pause();
    closeCutscene();
    EventBus.emit("cutscene:complete", undefined);
  }, [closeCutscene]);

  const play = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    video.play().catch((err: unknown) => {
      if (finishedRef.current) return;
      // Other refusals, like a format the browser cannot play, also fire
      // the error event, which finishes the video.
      if (!isAutoplayRefusal(err)) return;
      awaitingGestureRef.current = true;
      if (video.muted) {
        setHeld("video");
        return;
      }
      // Every browser plays a muted video without a gesture. When even that
      // is refused, as in iOS Low Power Mode, the first gesture starts it.
      video.muted = true;
      setHeld("sound");
      video.play().catch(() => {
        if (!finishedRef.current) setHeld("video");
      });
    });
  }, []);

  // Inside a click or key handler the browser lets the video play with
  // sound, so the first gesture unmutes it, or starts it if still refused.
  const unlock = useCallback(() => {
    const video = videoRef.current;
    if (!video || !awaitingGestureRef.current || finishedRef.current) return;
    awaitingGestureRef.current = false;
    setHeld(null);
    video.muted = muted;
    if (video.paused) video.play().catch(() => {});
  }, [muted]);

  // React has no volume attribute and does not keep the muted one in sync,
  // so the properties are set.
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.volume = VOLUME;
    video.muted = muted;
  }, [muted]);

  useEffect(() => {
    if (!playing) return;
    if (failedRef.current) finish();
    else play();
  }, [playing, play, finish]);

  const fail = useCallback(() => {
    if (playing) finish();
    else failedRef.current = true;
  }, [playing, finish]);

  // No key reaches the game or the overlay shortcuts while the video is up.
  // ESC skips it once it plays. Any other key, or a click, brings in the
  // sound the browser held back. Browsers do not count ESC as a gesture.
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      e.stopPropagation();
      if (!playing) return;
      if (e.key === "Escape") {
        e.preventDefault();
        // A held key repeats. Only a new press skips, so the ESC held to
        // end a call does not skip the video that plays next.
        if (!e.repeat) finish();
        return;
      }
      unlock();
    };
    window.addEventListener("keydown", handleKeyDown, true);
    return () => window.removeEventListener("keydown", handleKeyDown, true);
  }, [playing, finish, unlock]);

  useEffect(() => {
    if (!playing) return;
    window.addEventListener("click", unlock, true);
    return () => window.removeEventListener("click", unlock, true);
  }, [playing, unlock]);

  return (
    <Box
      data-testid="cutscene"
      sx={{
        position: "absolute",
        inset: 0,
        bgcolor: "#000",
        pointerEvents: "auto",
      }}
    >
      <Video
        ref={videoRef}
        src={src}
        preload="auto"
        playsInline
        onEnded={finish}
        onError={fail}
      />
      {showFreeLabel && <FreeGameLabel />}
      {playing && held && (
        <Typography
          role="status"
          sx={{
            ...labelXs,
            fontSize: "1rem",
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 24,
            textAlign: "center",
            py: 1.25,
            color: "#fff",
            textShadow: "0 1px 4px rgba(0, 0, 0, 0.8)",
            pointerEvents: "none",
          }}
        >
          {HINTS[held]}
        </Typography>
      )}
      {playing && (
        <RepairButton
          variant="ghost"
          onClick={finish}
          sx={{ position: "absolute", right: 24, bottom: 24 }}
        >
          {SKIP}
        </RepairButton>
      )}
    </Box>
  );
}

function isAutoplayRefusal(err: unknown): boolean {
  return (err as { name?: string } | null)?.name === "NotAllowedError";
}
