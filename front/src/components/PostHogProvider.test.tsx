import { cleanup, render, screen } from "@testing-library/react";
import { act } from "react";
import {
  usePostHogDistinctId,
  usePostHogReady,
} from "../lib/posthog/PostHogReadyContext";
import { stripUrlTokens } from "../lib/posthog/stripUrlTokens";
import { PostHogProvider } from "./PostHogProvider";

afterEach(cleanup);

const mockClientEnv: {
  env: string;
  posthogKey: string | undefined;
  posthogHost: string;
} = {
  env: "development",
  posthogKey: "phc_test",
  posthogHost: "https://us.i.posthog.com",
};

jest.mock("../lib/env", () => ({
  env: {
    get client() {
      return mockClientEnv;
    },
  },
}));

const mockInit = jest.fn();
const mockGetDistinctId = jest.fn(() => "ph-distinct-id");
const mockOptIn = jest.fn();
const mockOptOut = jest.fn();
jest.mock("posthog-js", () => ({
  __esModule: true,
  default: {
    init: (...args: unknown[]) => mockInit(...args),
    get_distinct_id: () => mockGetDistinctId(),
    set_config: jest.fn(),
    opt_in_capturing: () => mockOptIn(),
    opt_out_capturing: () => mockOptOut(),
    startSessionRecording: jest.fn(),
    stopSessionRecording: jest.fn(),
  },
}));

function setConsent(categories: string[] | null) {
  // biome-ignore lint/suspicious/noDocumentCookie: test setup
  document.cookie =
    categories === null
      ? "cc_cookie=; max-age=0; path=/"
      : `cc_cookie=${encodeURIComponent(JSON.stringify({ categories }))}; path=/`;
}

jest.mock("posthog-js/react", () => ({
  PostHogProvider: ({ children }: { children: React.ReactNode }) => children,
}));

function Probe() {
  const ready = usePostHogReady();
  const distinctId = usePostHogDistinctId();
  return (
    <p>
      {ready ? "ready" : "pending"}:{distinctId ?? "none"}
    </p>
  );
}

async function renderProvider() {
  render(
    <PostHogProvider>
      <Probe />
    </PostHogProvider>,
  );
  await act(async () => {
    await new Promise((r) => setTimeout(r, 0));
  });
}

describe("PostHogProvider", () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    setConsent(null);
    mockOptIn.mockReset();
    mockOptOut.mockReset();
    mockInit.mockReset();
    mockClientEnv.posthogKey = "phc_test";
    global.fetch = jest.fn();
  });

  afterEach(() => {
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it("starts with the PostHog distinct id and no request to the back", async () => {
    await renderProvider();

    expect(screen.getByText("ready:ph-distinct-id")).toBeTruthy();
    expect(mockInit).toHaveBeenCalledTimes(1);
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it("strips the link token from every event before it is sent", async () => {
    await renderProvider();

    const config = mockInit.mock.calls[0][1] as { before_send?: unknown };
    expect(config.before_send).toBe(stripUrlTokens);
  });

  it("starts with the stub and no distinct id when no key is set", async () => {
    mockClientEnv.posthogKey = undefined;
    jest.spyOn(console, "warn").mockImplementation(() => {});

    await renderProvider();

    expect(screen.getByText("ready:none")).toBeTruthy();
    expect(mockInit).not.toHaveBeenCalled();
  });

  it("starts with the stub when posthog.init throws", async () => {
    mockInit.mockImplementation(() => {
      throw new Error("init failed");
    });
    jest.spyOn(console, "error").mockImplementation(() => {});

    await renderProvider();

    expect(screen.getByText("ready:none")).toBeTruthy();
    expect(console.error).toHaveBeenCalledWith(
      "[PostHog] init failed. Using PostHogStub.",
      expect.any(Error),
    );
  });

  it("captures nothing before the diagnostics consent", async () => {
    await renderProvider();

    expect(mockInit.mock.calls[0][1]).toMatchObject({
      opt_out_capturing_by_default: true,
      persistence: "memory",
      disable_session_recording: true,
    });
  });

  it("captures from the start with the diagnostics consent", async () => {
    setConsent(["necessary", "analytics"]);

    await renderProvider();

    expect(mockInit.mock.calls[0][1]).toMatchObject({
      opt_out_capturing_by_default: false,
      persistence: "localStorage+cookie",
      disable_session_recording: false,
    });
  });

  it("opts in and out when the choice changes", async () => {
    await renderProvider();

    setConsent(["necessary", "analytics"]);
    window.dispatchEvent(new Event("desconfia:consent-changed"));
    expect(mockOptIn).toHaveBeenCalledTimes(1);

    setConsent(["necessary"]);
    window.dispatchEvent(new Event("desconfia:consent-changed"));
    expect(mockOptOut).toHaveBeenCalledTimes(1);
  });
});
