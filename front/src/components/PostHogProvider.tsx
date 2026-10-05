"use client";

import posthog from "posthog-js";
import { PostHogProvider as PHProvider } from "posthog-js/react";
import { useEffect, useState } from "react";
import { env } from "../lib/env";
import { FeatureFlagProvider } from "../lib/posthog/FeatureFlagContext";
import { PostHogStub } from "../lib/posthogStub";

interface PostHogBootstrapData {
  distinctId: string;
  featureFlags: Record<string, string | boolean | number>;
}

// The game boots only once the bootstrap settles, so the request must not
// hang. Same bound the removed PlayerGuard gave the guest flag.
export const BOOTSTRAP_TIMEOUT_MS = 5_000;

async function fetchBootstrap(): Promise<PostHogBootstrapData | null> {
  try {
    const apiUrl = env.client.apiUrl || "";
    const url = apiUrl
      ? `${apiUrl}/api/v1/posthog/bootstrap`
      : "/api/v1/posthog/bootstrap";
    const response = await fetch(url, {
      signal: AbortSignal.timeout(BOOTSTRAP_TIMEOUT_MS),
    });
    if (!response.ok) {
      return null;
    }
    return (await response.json()) as PostHogBootstrapData;
  } catch {
    return null;
  }
}

export function PostHogProvider({ children }: { children: React.ReactNode }) {
  const [client, setClient] = useState<typeof posthog | PostHogStub | null>(
    null,
  );
  const [bootstrapData, setBootstrapData] =
    useState<PostHogBootstrapData | null>(null);

  useEffect(() => {
    const key = env.client.posthogKey;
    const host = env.client.posthogHost;
    const environment = env.client.env;

    if (!key) {
      console.warn(
        "[PostHog] No key set. Using PostHogStub. Events will be logged to console only.",
      );
      setClient(new PostHogStub());
      return;
    }

    void (async () => {
      const bootstrap = await fetchBootstrap();
      setBootstrapData(bootstrap);

      const recordSessionsPercent =
        typeof bootstrap?.featureFlags?.session_replay_sampling_rate ===
        "number"
          ? (bootstrap.featureFlags.session_replay_sampling_rate as number)
          : 1.0;

      try {
        posthog.init(key, {
          api_host: host || "https://us.i.posthog.com",
          autocapture: false,
          capture_pageview: false,
          capture_web_vitals: true,
          capture_dead_clicks: true,
          record_sessions_percent: recordSessionsPercent,
          record_canvas: environment === "production",
          opt_in_site_apps: environment === "production",
          __add_tracing_headers: [],
          bootstrap: {
            distinctID: bootstrap?.distinctId,
            featureFlags: bootstrap?.featureFlags ?? {},
          },
          loaded: (ph) => {
            if (environment === "development") {
              ph.debug();
            }
            ph.register({ environment });
          },
        } as Parameters<typeof posthog.init>[1]);

        setClient(posthog);
      } catch (error) {
        // Without a client the game never boots. Fall back to the stub, as
        // when no key is set.
        console.error("[PostHog] init failed. Using PostHogStub.", error);
        setClient(new PostHogStub());
      }
    })();
  }, []);

  if (!client) return <>{children}</>;

  return (
    <PHProvider client={client as unknown as typeof posthog}>
      <FeatureFlagProvider
        initialData={
          bootstrapData
            ? {
                distinctId: bootstrapData.distinctId,
                featureFlags: bootstrapData.featureFlags,
              }
            : undefined
        }
      >
        {children}
      </FeatureFlagProvider>
    </PHProvider>
  );
}
