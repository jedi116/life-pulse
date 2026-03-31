import { test, expect } from "../helpers/testHarness";

import { testIds } from "../../src/lib/testIds";

test("settings updates persist and strict mode confirmation is deterministic", async ({ page, app }) => {
  await app.goto("/");
  await app.seedAuthenticated();

  await page.getByTestId(testIds.tabs.settings).click();
  await expect(page.getByTestId(testIds.screen.settings)).toBeVisible();

  await app.step("update profile and preferences", async () => {
    await page.getByTestId(testIds.settings.name).fill("QA Captain");
    await page.getByTestId(testIds.settings.timezone).fill("America/Chicago");
    await page.getByTestId(testIds.settings.defaultView("weekly")).click();
    await page.getByTestId(testIds.settings.weekStart(0)).click();
    await page.getByTestId(testIds.settings.themeMode("dark")).click();
    await page.getByTestId(testIds.settings.themeStyle("neon")).click();
    await page.getByTestId(testIds.settings.streakThreshold(90)).click();
  });

  await app.step("cancel strict mode disable by default", async () => {
    await page.getByTestId(testIds.settings.strictMode).click();
  });

  let appState = await app.getAppState();
  expect(appState.user?.name).toBe("QA Captain");
  expect(appState.user?.timezone).toBe("America/Chicago");
  expect(appState.user?.settings.defaultView).toBe("weekly");
  expect(appState.user?.settings.weekStartDay).toBe(0);
  expect(appState.user?.settings.themeMode).toBe("dark");
  expect(appState.user?.settings.themeStyle).toBe("neon");
  expect(appState.user?.settings.streakThreshold).toBe(90);
  expect(appState.user?.settings.strictMode).toBe(true);

  await app.step("disable strict mode with explicit confirm", async () => {
    await app.setConfirmResponse(testIds.confirm.strictModeDisable, "confirm");
    await page.getByTestId(testIds.settings.strictMode).click();
    await page.getByTestId(testIds.settings.notifications).click();
  });

  appState = await app.getAppState();
  expect(appState.user?.settings.strictMode).toBe(false);
  expect(appState.user?.settings.notificationsEnabled).toBe(false);

  await page.getByTestId(testIds.tabs.dashboard).click();
  await page.getByTestId(testIds.tabs.settings).click();
  await expect(page.getByTestId(testIds.settings.name)).toHaveValue("QA Captain");
  await expect(page.getByTestId(testIds.settings.timezone)).toHaveValue("America/Chicago");
});
