"use client";

import posthog from "posthog-js";
import { PostHogProvider as PHProvider } from "posthog-js/react";
import { useEffect, useState } from "react";
import {
  CONSENT_CHANGED_EVENT,
  DIAGNOSTICS,
  hasBrowserConsent,
} from "../lib/consent/categories";
import { env } from "../lib/env";
import { PostHogReadyProvider } from "../lib/posthog/PostHogReadyContext";
import { identifyParticipant } from "../lib/posthog/participant";
import { stripUrlTokens } from "../lib/posthog/stripUrlTokens";
import { PostHogStub } from "../lib/posthogStub";

interface PostHogClientState {
  client: typeof posthog | PostHogStub;
  // Null with the stub, so the guest id never reuses a throwaway stub id.
  distinctId: string | null;
}

/** Follows a change of the diagnostics consent without a reload. */
function applyDiagnosticsConsent(): void {
  if (hasBrowserConsent(DIAGNOSTICS)) {
    posthog.set_config({ persistence: "localStorage+cookie" });
    posthog.opt_in_capturing();
    posthog.startSessionRecording();
  } else {
    posthog.stopSessionRecording();
    posthog.opt_out_capturing();
  }
}

export function PostHogProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PostHogClientState | null>(null);

  useEffect(() => {
    const key = env.client.posthogKey;
    const host = env.client.posthogHost;
    const environment = env.client.env;

    if (!key) {
      console.warn(
        "[PostHog] No key set. Using PostHogStub. Events will be logged to console only.",
      );
      setState({ client: new PostHogStub(), distinctId: null });
      return;
    }

    // PostHog captures only with the diagnostics consent of the cookie
    // banner. Before it, nothing is stored or sent, and the distinct id
    // lives in memory.
    const consented = hasBrowserConsent(DIAGNOSTICS);

    try {
      posthog.init(key, {
        api_host: host || "https://us.i.posthog.com",
        opt_out_capturing_by_default: !consented,
        persistence: consented ? "localStorage+cookie" : "memory",
        disable_session_recording: !consented,
        // Clicks on the React panels show up in session replay. Inside the
        // Phaser canvas there is nothing to capture.
        autocapture: true,
        capture_pageview: false,
        capture_web_vitals: true,
        capture_dead_clicks: true,
        capture_exceptions: true,
        // The game draws on a canvas, which replay skips unless asked.
        // Inputs stay masked, the default.
        session_recording: {
          captureCanvas: {
            recordCanvas: true,
            canvasFps: 15,
            canvasQuality: "0.4",
          },
        },
        // The e-mail confirmation and password reset links carry a
        // single-use token in the URL. It never goes to PostHog.
        before_send: stripUrlTokens,
        opt_in_site_apps: environment === "production",
        __add_tracing_headers: [],
        loaded: (ph) => {
          if (environment === "development") {
            ph.debug();
          }
          ph.register({ environment });
        },
      } as Parameters<typeof posthog.init>[1]);

      // Before reading the distinct id, so the game boots as the participant.
      identifyParticipant(posthog, window.location.search);

      // init creates the anonymous distinct id synchronously, from the
      // persisted one when the player has been here before.
      setState({ client: posthog, distinctId: posthog.get_distinct_id() });
      window.addEventListener(CONSENT_CHANGED_EVENT, applyDiagnosticsConsent);
    } catch (error) {
      // Without a client the game never boots. Fall back to the stub, as
      // when no key is set.
      console.error("[PostHog] init failed. Using PostHogStub.", error);
      setState({ client: new PostHogStub(), distinctId: null });
    }
    return () =>
      window.removeEventListener(
        CONSENT_CHANGED_EVENT,
        applyDiagnosticsConsent,
      );
  }, []);

  if (!state) return <>{children}</>;

  return (
    <PHProvider client={state.client as unknown as typeof posthog}>
      <PostHogReadyProvider distinctId={state.distinctId}>
        {children}
      </PostHogReadyProvider>
    </PHProvider>
  );
}
