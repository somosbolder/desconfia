import type { ReactNode } from "react";
import { ConsentBanner } from "@/components/ConsentBanner";
import { LayoutConfig } from "@/game/constants/LayoutConfig";

/**
 * The cookie banner lives here and on /privacidade, not in the root layout,
 * so the institution's panel, login and sign-up never show it. The invite
 * link opens /game, so the claim of `lib/inviteAttribution.ts` still waits
 * for the choice made in this banner.
 */
export default function GameLayout({ children }: { children: ReactNode }) {
  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: LayoutConfig.COLORS.MAP_BG_CSS,
      }}
    >
      <ConsentBanner />
      {children}
    </div>
  );
}
