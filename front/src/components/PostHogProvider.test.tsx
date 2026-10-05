import { cleanup, render, screen } from "@testing-library/react";
import { act } from "react";
import { usePostHogBootstrapReady } from "../lib/posthog/FeatureFlagContext";
import { BOOTSTRAP_TIMEOUT_MS, PostHogProvider } from "./PostHogProvider";

afterEach(cleanup);

jest.mock("../lib/env", () => ({
  env: {
    client: {
      apiUrl: "",
      env: "development",
      posthogKey: "phc_test",
      posthogHost: "https://us.i.posthog.com",
    },
  },
}));

const mockInit = jest.fn();
jest.mock("posthog-js", () => ({
  __esModule: true,
  default: { init: (...args: unknown[]) => mockInit(...args) },
}));

jest.mock("posthog-js/react", () => ({
  PostHogProvider: ({ children }: { children: React.ReactNode }) => children,
}));

function BootstrapProbe() {
  return <p>{usePostHogBootstrapReady() ? "ready" : "pending"}</p>;
}

function renderProvider() {
  return render(
    <PostHogProvider>
      <BootstrapProbe />
    </PostHogProvider>,
  );
}

async function flush() {
  await act(async () => {
    await new Promise((r) => setTimeout(r, 0));
  });
}

describe("PostHogProvider", () => {
  const originalFetch = global.fetch;
  let timeoutController: AbortController;

  beforeEach(() => {
    mockInit.mockReset();
    // The bootstrap request is bound by AbortSignal.timeout. The tests abort
    // the signal themselves instead of waiting on the real timer.
    timeoutController = new AbortController();
    jest
      .spyOn(AbortSignal, "timeout")
      .mockReturnValue(timeoutController.signal);
  });

  afterEach(() => {
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it("boots once the bootstrap request times out", async () => {
    global.fetch = jest.fn(
      (_url: RequestInfo | URL, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () =>
            reject(new DOMException("timed out", "TimeoutError")),
          );
        }),
    );

    renderProvider();
    await flush();

    expect(AbortSignal.timeout).toHaveBeenCalledWith(BOOTSTRAP_TIMEOUT_MS);
    expect(screen.getByText("pending")).toBeTruthy();

    timeoutController.abort();
    await flush();

    expect(screen.getByText("ready")).toBeTruthy();
    expect(mockInit).toHaveBeenCalledTimes(1);
  });

  it("boots with the stub when posthog.init throws", async () => {
    global.fetch = jest.fn(async () => ({
      ok: true,
      json: async () => ({ distinctId: "abc", featureFlags: {} }),
    })) as unknown as typeof fetch;
    mockInit.mockImplementation(() => {
      throw new Error("init failed");
    });
    jest.spyOn(console, "error").mockImplementation(() => {});

    renderProvider();
    await flush();

    expect(screen.getByText("ready")).toBeTruthy();
    expect(console.error).toHaveBeenCalledWith(
      "[PostHog] init failed. Using PostHogStub.",
      expect.any(Error),
    );
  });
});
