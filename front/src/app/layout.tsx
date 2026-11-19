import type { Metadata } from "next";
import type { ReactNode } from "react";
import { ConsentBanner } from "@/components/ConsentBanner";
import PostHogPageView from "@/components/PostHogPageView";
import { PostHogProvider } from "@/components/PostHogProvider";
import { ThemeRegistry } from "@/components/ThemeRegistry";
import { ToastProvider } from "@/components/ToastProvider";

export const metadata: Metadata = {
  title: "DesconfIA",
  description:
    "Jogo que treina profissionais a verificar respostas de IA antes de usá-las no trabalho.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR" style={{ margin: 0, padding: 0, height: "100%" }}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;700&family=Jockey+One&family=DM+Sans:wght@400;500;700&family=JetBrains+Mono:wght@400;600&family=Space+Grotesk:wght@500;700&family=Sora:wght@400;500;600;700&family=Pixelify+Sans:wght@400;600&family=Press+Start+2P&display=swap"
          rel="stylesheet"
        />
      </head>
      <body
        style={{ margin: 0, padding: 0, height: "100vh", overflow: "hidden" }}
      >
        <PostHogProvider>
          <ThemeRegistry>
            <ToastProvider>
              <PostHogPageView />
              <ConsentBanner />
              {children}
            </ToastProvider>
          </ThemeRegistry>
        </PostHogProvider>
      </body>
    </html>
  );
}
