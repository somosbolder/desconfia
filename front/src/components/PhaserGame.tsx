"use client";

import dynamic from "next/dynamic";
import posthog from "posthog-js";
import { useEffect, useRef, useState } from "react";
// Type-only: the value is pulled in through the dynamic import below, so
// Phaser stays out of the bundle this component ships with.
import type { AudioManager as AudioManagerType } from "../game/audio";
import { LayoutConfig } from "../game/constants/LayoutConfig";
import { AudioAccessibilityService } from "../lib/audio";
import { getOrCreateGuestSessionId } from "../lib/guestSession";
import {
  usePostHogDistinctId,
  usePostHogReady,
} from "../lib/posthog/PostHogReadyContext";
import { EventBus } from "../shared/events/event-bus";
import LoadingGameScreen from "./LoadingGameScreen";
import LoadingScreen from "./LoadingScreen";

const GameOverlay = dynamic(
  () =>
    import("@/ui/overlay/GameOverlay").then((m) => ({ default: m.default })),
  { ssr: false },
);

// Keeps LoadingGameScreen visible for at least this long so it doesn't
// flash by unread when assets load from cache.
const MIN_LEVEL_LOADING_MS = 5000;

export default function PhaserGame() {
  const posthogDistinctId = usePostHogDistinctId();
  // The guest id reuses the PostHog distinct id on a first visit, so the game
  // waits for PostHog to start. It starts with or without an id.
  const posthogReady = usePostHogReady();
  const gameRef = useRef<Phaser.Game | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasViewportCleanupRef = useRef<(() => void) | null>(null);
  const audioManagerRef = useRef<typeof AudioManagerType | null>(null);
  const resumeAudioRef = useRef<(() => void) | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadingLevelId, setLoadingLevelId] = useState<string | undefined>();
  const [loadingProgress, setLoadingProgress] = useState<number | undefined>();
  const [overlayMounted, setOverlayMounted] = useState(false);
  const loadingStartedAtRef = useRef<number | null>(null);
  const currentLevelIdRef = useRef<string | undefined>(undefined);
  const minLoadingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );
  const gameLoadSuccessSentRef = useRef(false);
  const gameLoadFailedSentRef = useRef(false);

  // The Game scene holds what the player must watch, like the office
  // briefing, until the loading screen is gone.
  useEffect(() => {
    if (!isLoading) EventBus.emit("loading:hidden", undefined);
  }, [isLoading]);

  useEffect(() => {
    const handleLoadingStart = (event: Event) => {
      const customEvent = event as CustomEvent<{
        type?: string;
        levelId?: string;
      }>;
      if (minLoadingTimeoutRef.current) {
        clearTimeout(minLoadingTimeoutRef.current);
        minLoadingTimeoutRef.current = null;
      }
      gameLoadSuccessSentRef.current = false;
      loadingStartedAtRef.current = Date.now();
      currentLevelIdRef.current = customEvent.detail?.levelId;
      setLoadingLevelId(customEvent.detail?.levelId);
      setLoadingProgress(undefined);
      setIsLoading(true);
    };

    const handleLoadingProgress = (event: Event) => {
      const customEvent = event as CustomEvent<{ progress: number }>;
      setLoadingProgress(customEvent.detail?.progress);
    };

    const handleLoadingComplete = () => {
      const elapsed = loadingStartedAtRef.current
        ? Date.now() - loadingStartedAtRef.current
        : MIN_LEVEL_LOADING_MS;

      if (!gameLoadSuccessSentRef.current) {
        gameLoadSuccessSentRef.current = true;
        posthog.capture("game_load_success", {
          level_id: currentLevelIdRef.current,
          loading_time_ms: elapsed,
        });
      }

      const remaining = Math.max(0, MIN_LEVEL_LOADING_MS - elapsed);

      if (remaining === 0) {
        setIsLoading(false);
        return;
      }

      minLoadingTimeoutRef.current = setTimeout(() => {
        minLoadingTimeoutRef.current = null;
        setIsLoading(false);
      }, remaining);
    };

    const handleLoadingError = (_event: Event) => {};

    if (
      typeof window === "undefined" ||
      !containerRef.current ||
      !posthogReady
    ) {
      return;
    }

    // Set by the cleanup below, read by the async boot. The previous guard
    // here bailed out of a second effect run whenever an init was already in
    // flight, and bailed out before returning a cleanup. Under React
    // StrictMode, which mounts, unmounts and remounts in dev, the only
    // surviving effect run owned no cleanup at all and the game was never
    // destroyed.
    let cancelled = false;

    // Registered only once the guard above has passed, so every run that
    // adds these listeners also returns the cleanup that removes them.
    // Registering them before an early return leaked one listener set per
    // bail.
    window.addEventListener("phaser-loading-start", handleLoadingStart);
    window.addEventListener("phaser-loading-progress", handleLoadingProgress);
    window.addEventListener("phaser-loading-complete", handleLoadingComplete);
    window.addEventListener("phaser-loading-error", handleLoadingError);

    const initGame = async () => {
      let stage: "player_id_resolution" | "module_import" | "phaser_init" =
        "player_id_resolution";
      try {
        const playerId = getOrCreateGuestSessionId(posthogDistinctId);

        if (!playerId) {
          throw new Error("Player ID is required to start the game.");
        }

        stage = "module_import";
        // Same chunk graph, since the scenes already import the audio
        // module. The reference lets the cleanup silence the singleton
        // without Phaser entering this bundle.
        const [{ default: StartGame }, { AudioManager }] = await Promise.all([
          import("../game/main"),
          import("../game/audio"),
        ]);

        // The effect can be torn down while the imports above are in
        // flight. StrictMode does it on every dev mount, and so does a
        // player who leaves during loading. No cleanup would be left to own
        // the game, so none is booted. There is no await between this check
        // and the assignment to gameRef, so the game is owned from the
        // moment it exists.
        if (cancelled) return;
        audioManagerRef.current = AudioManager;

        stage = "phaser_init";
        const game = StartGame("game-container", playerId);
        gameRef.current = game;

        const emitCanvasViewport = () => {
          const canvas = game.canvas;
          const container = containerRef.current;
          if (!canvas || !container) return;
          const canvasRect = canvas.getBoundingClientRect();
          const containerRect = container.getBoundingClientRect();
          EventBus.emit("canvas:viewport-changed", {
            left: canvasRect.left - containerRect.left,
            top: canvasRect.top - containerRect.top,
            width: canvasRect.width,
            height: canvasRect.height,
            scaleX: canvasRect.width / LayoutConfig.GAME.WIDTH,
            scaleY: canvasRect.height / LayoutConfig.GAME.HEIGHT,
          });
        };
        emitCanvasViewport();
        requestAnimationFrame(emitCanvasViewport);
        game.scale.on("resize", emitCanvasViewport);
        window.addEventListener("resize", emitCanvasViewport);
        canvasViewportCleanupRef.current = () => {
          game.scale.off("resize", emitCanvasViewport);
          window.removeEventListener("resize", emitCanvasViewport);
        };

        // Pass Phaser's sound manager for TTS volume ducking
        AudioAccessibilityService.setSoundManager(game.sound);

        // Resume AudioContext after first user gesture (Chrome autoplay policy)
        const resumeAudio = () => {
          const soundManager = game.sound as Phaser.Sound.WebAudioSoundManager;
          if (soundManager?.context?.state === "suspended") {
            soundManager.context.resume();
          }
          document.removeEventListener("click", resumeAudio);
          document.removeEventListener("keydown", resumeAudio);
        };
        document.addEventListener("click", resumeAudio);
        document.addEventListener("keydown", resumeAudio);
        resumeAudioRef.current = resumeAudio;

        setIsLoading(false);
        setOverlayMounted(true);
      } catch (err) {
        if (!gameLoadFailedSentRef.current) {
          gameLoadFailedSentRef.current = true;
          posthog.capture("game_load_failed", {
            error_message: err instanceof Error ? err.message : String(err),
            error_type: err instanceof Error ? err.name : "unknown",
            loading_stage: stage,
          });
        }
        console.error("[PhaserGame] Error initializing game:", err);
        setIsLoading(false);
      }
    };

    void initGame();

    return () => {
      cancelled = true;
      if (resumeAudioRef.current) {
        document.removeEventListener("click", resumeAudioRef.current);
        document.removeEventListener("keydown", resumeAudioRef.current);
        resumeAudioRef.current = null;
      }
      window.removeEventListener("phaser-loading-start", handleLoadingStart);
      window.removeEventListener(
        "phaser-loading-progress",
        handleLoadingProgress,
      );
      window.removeEventListener(
        "phaser-loading-complete",
        handleLoadingComplete,
      );
      window.removeEventListener("phaser-loading-error", handleLoadingError);
      if (minLoadingTimeoutRef.current) {
        clearTimeout(minLoadingTimeoutRef.current);
        minLoadingTimeoutRef.current = null;
      }
      if (canvasViewportCleanupRef.current) {
        canvasViewportCleanupRef.current();
        canvasViewportCleanupRef.current = null;
      }
      // Before the game: AudioManager is a module-level singleton that
      // outlives any one Phaser instance, and its sound handles belong to
      // the sound manager destroy() is about to tear down. Left alone, the
      // next game's first playMusic() would stop a sound that no longer
      // exists.
      if (audioManagerRef.current) {
        audioManagerRef.current.destroy();
        audioManagerRef.current = null;
      }
      if (gameRef.current) {
        // removeCanvas: React takes the container with it, and an orphaned
        // canvas still holds a WebGL context.
        gameRef.current.destroy(true);
        gameRef.current = null;
        gameLoadFailedSentRef.current = false;
      }
    };
  }, [posthogReady, posthogDistinctId]);

  return (
    <div
      ref={containerRef}
      id="game-container"
      style={{
        position: "relative",
        width: "100%",
        height: "100vh",
        overflow: "hidden",
        backgroundColor: "#000000",
      }}
    >
      {isLoading &&
        (loadingLevelId ? (
          <LoadingGameScreen progress={loadingProgress} />
        ) : (
          <LoadingScreen />
        ))}
      {overlayMounted && <GameOverlay />}
    </div>
  );
}
