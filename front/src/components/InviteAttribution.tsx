"use client";

import { useEffect } from "react";
import { startInviteAttribution } from "@/lib/inviteAttribution";

/**
 * Attributes the player to the invite link that opened the game, once they
 * accept the measurement. Renders nothing. See `lib/inviteAttribution.ts`.
 */
export default function InviteAttribution() {
  useEffect(() => startInviteAttribution(window.location.search), []);
  return null;
}
