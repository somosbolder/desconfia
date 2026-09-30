import axios, { type InternalAxiosRequestConfig } from "axios";
import posthog from "posthog-js";
import { env } from "@/lib/env";

let guestId: string | null = null;

export function setGuestId(id: string | null): void {
  guestId = id;
}

export function getGuestId(): string | null {
  return guestId;
}

const baseURL = env.client.apiUrl ? `${env.client.apiUrl}/api/v1` : "/api/v1";

// No withCredentials: the back reads no cookie. The player is identified by
// the x-guest-id header.
export const apiClient = axios.create({
  baseURL,
  headers: {
    "Content-Type": "application/json",
  },
});

apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  if (guestId && config.headers) {
    config.headers["x-guest-id"] = guestId;
  }

  if (posthog.__loaded) {
    const sessionId = posthog.get_session_id();
    const distinctId = posthog.get_distinct_id();

    if (sessionId) {
      config.headers["X-PostHog-Session-ID"] = sessionId;
    }
    if (distinctId) {
      config.headers["X-PostHog-Distinct-ID"] = distinctId;
    }
  }

  return config;
});
