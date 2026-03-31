import type { Page } from "@playwright/test";

import { expect } from "../helpers/liveHarness";
import { testIds } from "../../src/lib/testIds";

export function getLiveCredentials() {
  const email = process.env.LIFEPULSE_E2E_LIVE_EMAIL;
  const password = process.env.LIFEPULSE_E2E_LIVE_PASSWORD;

  if (!email || !password) {
    throw new Error(
      "Missing live E2E credentials. Set LIFEPULSE_E2E_LIVE_EMAIL and LIFEPULSE_E2E_LIVE_PASSWORD before running the live suite."
    );
  }

  return { email, password };
}

export async function openModuleManager(page: Page) {
  await page.getByTestId(testIds.tabs.settings).click();
  await page.getByTestId(testIds.settings.openModuleManager).click();
  await expect(page.getByTestId(testIds.screen.moduleManager)).toBeVisible();
}
