import path from "node:path";

import { defineConfig, devices } from "@playwright/test";

const artifactRoot = path.resolve(__dirname, "artifacts/latest");

export default defineConfig({
  testDir: path.resolve(__dirname, "tests"),
  outputDir: path.resolve(artifactRoot, "test-results"),
  timeout: 90_000,
  expect: {
    timeout: 10_000
  },
  fullyParallel: false,
  reporter: [
    ["list"],
    ["html", { open: "never", outputFolder: path.resolve(artifactRoot, "playwright-report") }],
    [path.resolve(__dirname, "reporters/summaryReporter.ts")]
  ],
  use: {
    baseURL: "http://127.0.0.1:8081",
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
    command: "CI=1 EXPO_PUBLIC_E2E=1 npx expo start --web --port 8081",
    cwd: path.resolve(__dirname, ".."),
    url: "http://127.0.0.1:8081",
    reuseExistingServer: process.env.LIFEPULSE_E2E_REUSE_SERVER === "1",
    timeout: 180_000
  }
});
