"use client";

import { createContext, type ReactNode, useContext } from "react";

const DistinctIdContext = createContext<string | null>(null);

// PostHogProvider mounts PostHogReadyProvider once the client exists, the
// real one or the stub. Outside it, PostHog is still starting.
const ReadyContext = createContext(false);

export function PostHogReadyProvider({
  children,
  distinctId,
}: {
  children: ReactNode;
  distinctId: string | null;
}) {
  return (
    <ReadyContext.Provider value={true}>
      <DistinctIdContext.Provider value={distinctId}>
        {children}
      </DistinctIdContext.Provider>
    </ReadyContext.Provider>
  );
}

export function usePostHogDistinctId(): string | null {
  return useContext(DistinctIdContext);
}

export function usePostHogReady(): boolean {
  return useContext(ReadyContext);
}
