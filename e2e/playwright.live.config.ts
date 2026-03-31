import path from "node:path";

import { defineConfig, devices } from "@playwright/test";

const artifactRoot = path.resolve(__dirname, "artifacts/live/latest");

process.env.LIFEPULSE_E2E_ARTIFACT_ROOT = artifactRoot;

export default defineConfig({
  testDir: path.resolve(__dirname, "live"),
  outputDir: path.resolve(artifactRoot, "test-results"),
  timeout: 120_000,
  expect: {
    timeout: 15_000
  },
  fullyParallel: false,
  workers: 1,
  reporter: [
    ["list"],
    ["html", { open: "never", outputFolder: path.resolve(artifactRoot, "playwright-report") }],
    [path.resolve(__dirname, "reporters/summaryReporter.ts")]
  ],
  use: {
    baseURL: "http://127.0.0.1:8082",
    headless: true,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "off",
    testIdAttribute: "data-testid"
  },
  projects: [
    {
      name: "desktop-chromium",
      use: {
        browserName: "chromium",
        viewport: { width: 1440, height: 1080 }
      }
    },
    {
      name: "mobile-chromium",
      use: {
        ...devices["iPhone 13"],
        browserName: "chromium"
      }
    }
  ],
  webServer: {
    command: "CI=1 EXPO_PUBLIC_E2E_LIVE=1 npx expo start --web --port 8082",
    cwd: path.resolve(__dirname, ".."),
    url: "http://127.0.0.1:8082",
    reuseExistingServer: process.env.LIFEPULSE_E2E_REUSE_SERVER === "1",
    timeout: 180_000
  }
});
