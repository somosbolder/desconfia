import type { CaptureResult } from "posthog-js";
import { stripUrlToken, stripUrlTokens } from "./stripUrlTokens";

function event(
  properties: Record<string, unknown>,
  extra: Partial<CaptureResult> = {},
): CaptureResult {
  return { uuid: "1", event: "$pageview", properties, ...extra };
}

describe("stripUrlToken", () => {
  it("drops the token and keeps the other parameters", () => {
    expect(
      stripUrlToken(
        "https://desconfia.exemplo/reset-password?token=abc123&utm_source=email",
      ),
    ).toBe("https://desconfia.exemplo/reset-password?utm_source=email");
  });

  it("leaves a URL without a token untouched", () => {
    const url = "https://desconfia.exemplo/game?participante=P03";
    expect(stripUrlToken(url)).toBe(url);
  });

  it("drops the token from a value that is not an absolute URL", () => {
    expect(stripUrlToken("/verify-email?token=abc123")).not.toContain("abc123");
  });
});

describe("stripUrlTokens", () => {
  it("removes the token from the URLs of a page view", () => {
    const result = stripUrlTokens(
      event({
        token: "phc_project_key",
        $current_url: "https://desconfia.exemplo/verify-email?token=abc123",
        $referrer: "https://desconfia.exemplo/reset-password?token=def456",
        $session_entry_url:
          "https://desconfia.exemplo/verify-email?token=abc123",
        $pathname: "/verify-email",
      }),
    );

    expect(JSON.stringify(result)).not.toMatch(/abc123|def456/);
    // The project key PostHog sends as `token` stays as it is.
    expect(result?.properties.token).toBe("phc_project_key");
    expect(result?.properties.$current_url).toBe(
      "https://desconfia.exemplo/verify-email",
    );
  });

  it("removes the token from the person properties", () => {
    const result = stripUrlTokens(
      event(
        {},
        {
          $set_once: {
            $initial_current_url:
              "https://desconfia.exemplo/reset-password?token=abc123",
          },
        },
      ),
    );

    expect(JSON.stringify(result)).not.toContain("abc123");
  });

  it("removes the token from the URL a session replay records", () => {
    const result = stripUrlTokens({
      uuid: "1",
      event: "$snapshot",
      properties: {
        $snapshot_data: [
          {
            type: 4,
            data: {
              href: "https://desconfia.exemplo/reset-password?token=abc123",
            },
          },
        ],
      },
    });

    expect(JSON.stringify(result)).not.toContain("abc123");
  });
});
