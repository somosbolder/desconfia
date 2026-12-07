import { resolve } from "node:path";
import { defineConfig, devices } from "@playwright/test";
import { config } from "dotenv";

config({ path: resolve(__dirname, "../.env") });

// The suite runs against the dev container started by `make up`. It never
// starts a server itself: a `next dev` on the host shares `front/.next` with
// the container and corrupts its Turbopack cache.
const baseURL = `http://localhost:${process.env.FRONTEND_PORT || "3000"}`;

// Headless Chromium draws WebGL in software by default, at about 3 frames a
// second, and every input waits for a frame. These flags draw with the host
// GPU instead. Without a usable GPU driver they leave Chromium with no WebGL
// at all, and `waitForGameReady` fails the test. `E2E_SOFTWARE_GL=1` drops
// them, for a machine without a GPU. With them, decoding the intro video on
// the GPU crashes its process, and Chromium then has no WebGL for the rest
// of the run, so video decodes on the CPU.
const gpuArgs =
  process.env.E2E_SOFTWARE_GL === "1"
    ? []
    : ["--enable-gpu", "--use-angle=gl", "--disable-accelerated-video-decode"];

export default defineConfig({
  testDir: "./e2e",
  globalSetup: "./e2e/global-setup.ts",
  // Each test boots its own Phaser game, and the loading screen stays up for
  // at least 5 s per level. With software WebGL a floor takes about 25 s
  // alone and twice that with games running side by side, so tests run one
  // at a time.
  workers: 1,
  timeout: 60_000,
  expect: { timeout: 20_000 },
  reporter: "list",
  use: {
    baseURL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
        launchOptions: { args: gpuArgs },
      },
    },
  ],
});
