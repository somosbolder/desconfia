"use client";

import dynamic from "next/dynamic";
import InviteAttribution from "@/components/InviteAttribution";
import LoadingScreen from "@/components/LoadingScreen";

// PhaserGame imports the EventBus, which imports Phaser, and Phaser reads
// window when its module loads. The server renders the loading screen only.
const PhaserGame = dynamic(() => import("@/components/PhaserGame"), {
  ssr: false,
  loading: () => <LoadingScreen />,
});

export default function GamePage() {
  return (
    <>
      <InviteAttribution />
      <PhaserGame />
    </>
  );
}
