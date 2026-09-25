import type { ConfigService } from "../../../src/core/config/config.service";
import { PostHogService } from "../../../src/modules/posthog/posthog.service";

const mockCapture = jest.fn();
const mockCaptureException = jest.fn();
jest.mock("posthog-node", () => ({
  PostHog: jest.fn().mockImplementation(() => ({
    capture: mockCapture,
    captureException: mockCaptureException,
    shutdown: jest.fn(),
  })),
}));

function makeService(appEnv: string, nodeEnv = "production"): PostHogService {
  const config = {
    posthogApiKey: "phc_test",
    posthogHost: "https://us.i.posthog.com",
    appEnv,
    nodeEnv,
  } as unknown as ConfigService;
  return new PostHogService(config);
}

describe("PostHogService — environment tag", () => {
  beforeEach(() => {
    mockCapture.mockReset();
    mockCaptureException.mockReset();
  });

  it("tags events with APP_ENV, not NODE_ENV (staging runs NODE_ENV=production)", () => {
    makeService("staging").capture({
      event: "test_event",
      distinctId: "u1",
      properties: { source: "test" },
    });

    expect(mockCapture).toHaveBeenCalledWith(
      expect.objectContaining({
        event: "test_event",
        properties: { source: "test", environment: "staging" },
      }),
    );
  });

  it("tags production events as production", () => {
    makeService("production").capture({ event: "test_event" });

    expect(mockCapture.mock.calls[0][0].properties.environment).toBe(
      "production",
    );
  });

  it("tags exceptions with APP_ENV too", () => {
    const error = new Error("boom");
    makeService("staging").captureException(error, "u1", { area: "game" });

    expect(mockCaptureException).toHaveBeenCalledWith(error, "u1", {
      area: "game",
      environment: "staging",
    });
  });
});
