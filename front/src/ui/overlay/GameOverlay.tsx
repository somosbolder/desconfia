"use client";

import { useEffect } from "react";
import { EventBus } from "@/shared/events/event-bus";
import { BackpackHost } from "@/ui/backpack/BackpackHost";
import { BackpackTutorialHost } from "@/ui/backpack/BackpackTutorialHost";
import { CutsceneHost } from "@/ui/cutscene/CutsceneHost";
import { GameOverHost } from "@/ui/gameOver/GameOverHost";
import { useDialogueBridge } from "@/ui/hooks/useDialogueBridge";
import { useEventBridge } from "@/ui/hooks/useEventBridge";
import { MissionClockPanel } from "@/ui/hud/MissionClockPanel";
import { TopLeftHud } from "@/ui/hud/TopLeftHud";
import { TopRightHud } from "@/ui/hud/TopRightHud";
import { IntroSequence } from "@/ui/intro/IntroSequence";
import { LevelResultHost } from "@/ui/levelResult/LevelResultHost";
import { LevelTransitionHost } from "@/ui/levelTransition/LevelTransitionHost";
import BadgeGalleryPanel from "@/ui/panels/BadgeGalleryPanel";
import { ConfirmationPanel } from "@/ui/panels/ConfirmationPanel";
import { DialoguePanel } from "@/ui/panels/DialoguePanel";
import { ToastNotification } from "@/ui/panels/ToastNotification";
import { PauseMenuHost } from "@/ui/pause/PauseMenuHost";
import { canPause } from "@/ui/pause/pauseRules";
import { RepairHost } from "@/ui/repairs/RepairHost";
import { useDialogueStore } from "@/ui/state/dialogue-store";
import { UI_Z_INDEX, useGameUIStore } from "@/ui/state/game-ui-store";

export default function GameOverlay() {
  return (
    <div
      id="game-overlay"
      style={{
        position: "absolute",
        inset: 0,
        pointerEvents: "none",
        zIndex: UI_Z_INDEX.OVERLAY,
      }}
    >
      <OverlayContent />
    </div>
  );
}

function OverlayContent() {
  const pauseOpen = useGameUIStore((s) => s.pauseOpen);
  const gameStarted = useGameUIStore((s) => s.gameStarted);
  const dialogueOpen = useDialogueStore((s) => s.dialogueOpen);
  const dialogueMode = useDialogueStore((s) => s.dialogueMode);
  const badgeGalleryOpen = useGameUIStore((s) => s.badgeGalleryOpen);
  const repairOpen = useGameUIStore((s) => s.activeRepair !== null);
  const levelTransitionOpen = useGameUIStore((s) => s.levelTransition !== null);
  const levelResultOpen = useGameUIStore((s) => s.levelResult !== null);
  const gameOver = useGameUIStore((s) => s.gameOver);
  const backpackOpen = useGameUIStore((s) => s.backpackOpen);
  const setPauseOpen = useGameUIStore((s) => s.setPauseOpen);
  const addToast = useGameUIStore((s) => s.addToast);
  const dequeueDialogue = useDialogueStore((s) => s.dequeueDialogue);
  const introData = useGameUIStore((s) => s.introData);
  const setIntroData = useGameUIStore((s) => s.setIntroData);
  const cutsceneOpen = useGameUIStore((s) => s.cutscene !== null);

  useEventBridge();
  const { emitComplete, emitDismiss } = useDialogueBridge();
  const setBadgeGalleryOpen = useGameUIStore((s) => s.setBadgeGalleryOpen);
  const addUnlockedBadge = useGameUIStore((s) => s.addUnlockedBadge);

  useEffect(() => {
    const unsubToast = EventBus.on("ui:toast-show", (data) => {
      addToast(data.message, data.duration, data.iconSrc);
    });

    const unsubIntroStart = EventBus.on("intro:start", (data) => {
      setIntroData(data);
    });

    const unsubBadgeUnlocked = EventBus.on("badge:unlocked", (data) => {
      addUnlockedBadge(data.badgeId);
    });

    return () => {
      unsubToast();
      unsubIntroStart();
      unsubBadgeUnlocked();
    };
  }, [addToast, setIntroData, addUnlockedBadge]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.tagName === "INPUT" || target.tagName === "TEXTAREA") return;

      // ESC closes the gallery, or else pauses. The dialogues, the panels
      // and the open pause menu take ESC before it gets here.
      if (e.key === "Escape") {
        if (badgeGalleryOpen) {
          e.preventDefault();
          setBadgeGalleryOpen(false);
          return;
        }
        if (canPause()) {
          e.preventDefault();
          setPauseOpen(true);
          return;
        }
      }
      if (e.key === "b" || e.key === "B") {
        // B only closes the gallery while another panel holds the game.
        const panelOpen =
          pauseOpen ||
          dialogueOpen ||
          repairOpen ||
          levelTransitionOpen ||
          levelResultOpen ||
          gameOver ||
          backpackOpen;
        if (gameStarted && (badgeGalleryOpen || !panelOpen)) {
          setBadgeGalleryOpen(!badgeGalleryOpen);
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    pauseOpen,
    dialogueOpen,
    gameStarted,
    badgeGalleryOpen,
    repairOpen,
    levelTransitionOpen,
    levelResultOpen,
    gameOver,
    backpackOpen,
    setPauseOpen,
    setBadgeGalleryOpen,
  ]);

  useEffect(() => {
    if (!dialogueOpen && useDialogueStore.getState().dialogueQueue.length > 0) {
      EventBus.emit("dialogue:dequeue-started", undefined);
      dequeueDialogue();
    }
  }, [dialogueOpen, dequeueDialogue]);

  if (introData) {
    return (
      <div
        style={{
          position: "absolute",
          inset: 0,
          zIndex: UI_Z_INDEX.OVERLAY + 1000,
          pointerEvents: "auto",
        }}
      >
        <IntroSequence
          config={introData.config}
          levelId={introData.levelId}
          onComplete={() => {
            setIntroData(null);
          }}
        />
      </div>
    );
  }

  // The video covers the whole game, and holds every key while it is up.
  if (cutsceneOpen) {
    return <CutsceneHost />;
  }

  if (!gameStarted) {
    return null;
  }

  return (
    <>
      <TopLeftHud />
      <MissionClockPanel />
      <TopRightHud />
      <ToastNotification />
      <DialoguePanel onComplete={emitComplete} onDismiss={emitDismiss} />
      {dialogueOpen && dialogueMode === "confirmation" && (
        <ConfirmationPanel onComplete={emitComplete} onDismiss={emitDismiss} />
      )}
      <BadgeGalleryPanel />
      <RepairHost />
      <BackpackHost />
      <BackpackTutorialHost />
      <LevelTransitionHost />
      <LevelResultHost />
      <GameOverHost />
      <PauseMenuHost />
    </>
  );
}
