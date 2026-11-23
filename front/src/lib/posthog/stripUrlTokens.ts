import type { CaptureResult } from "posthog-js";

/**
 * Query parameter that carries the single-use secret of the e-mail
 * confirmation and password reset links, on `/verify-email` and
 * `/reset-password`.
 */
const SECRET_PARAM = "token";
const SECRET_PATTERN = new RegExp(`[?&]${SECRET_PARAM}=`);

/** rrweb's meta event, the one that records the page URL in a replay. */
const RRWEB_META_EVENT = 4;

/** The URL without its `token` parameter. Anything else comes back as is. */
export function stripUrlToken(value: string): string {
  if (!SECRET_PATTERN.test(value)) return value;
  try {
    const url = new URL(value);
    url.searchParams.delete(SECRET_PARAM);
    return url.toString();
  } catch {
    // Not an absolute URL, such as a bare query string. Drop the parameter
    // by hand.
    return value.replace(
      new RegExp(`([?&])${SECRET_PARAM}=[^&#]*&?`, "g"),
      "$1",
    );
  }
}

function stripStrings(record: Record<string, unknown> | undefined): void {
  if (!record) return;
  for (const [key, value] of Object.entries(record)) {
    if (typeof value === "string") record[key] = stripUrlToken(value);
  }
}

function stripReplayMeta(snapshotData: unknown): void {
  if (!Array.isArray(snapshotData)) return;
  for (const item of snapshotData) {
    const event = item as { type?: unknown; data?: { href?: unknown } };
    if (
      event?.type === RRWEB_META_EVENT &&
      typeof event.data?.href === "string"
    ) {
      event.data.href = stripUrlToken(event.data.href);
    }
  }
}

/**
 * `before_send` hook for PostHog. Removes the link token from every URL an
 * event carries: `$current_url`, `$referrer`, the initial and session entry
 * URLs, the person properties and the URL in a replay's meta event. Every
 * event goes through it, page views, autocapture and replay alike, so the
 * token never leaves the browser.
 */
export function stripUrlTokens(
  event: CaptureResult | null,
): CaptureResult | null {
  if (!event) return event;
  stripStrings(event.properties);
  stripStrings(event.$set);
  stripStrings(event.$set_once);
  stripReplayMeta(event.properties?.$snapshot_data);
  return event;
}
