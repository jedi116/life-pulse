import { test, expect } from "../helpers/liveHarness";

import { testIds } from "../../src/lib/testIds";
import { getLiveCredentials } from "./liveTestUtils";

test("live settings persist profile and preference updates through Convex", async ({ page, app }) => {
  const { email, password } = getLiveCredentials();

  await app.goto("/Auth/SignIn");
  await app.signIn(email, password);
  await app.prepareScenario("blank");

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

  await app.step("disable strict mode with explicit confirm and toggle notifications", async () => {
    await page.getByTestId(testIds.settings.notifications).click();
    await app.setConfirmResponse(testIds.confirm.strictModeDisable, "confirm");
    await page.getByTestId(testIds.settings.strictMode).click();
  });

  await expect
    .poll(async () => {
      const state = await app.getAppState();
      return {
        name: state.user?.name,
        timezone: state.user?.timezone,
        defaultView: state.user?.settings.defaultView,
        weekStartDay: state.user?.settings.weekStartDay,
        themeMode: state.user?.settings.themeMode,
        themeStyle: state.user?.settings.themeStyle,
        streakThreshold: state.user?.settings.streakThreshold,
        strictMode: state.user?.settings.strictMode,
        notificationsEnabled: state.user?.settings.notificationsEnabled
      };
    })
    .toEqual({
      name: "QA Captain",
      timezone: "America/Chicago",
      defaultView: "weekly",
      weekStartDay: 0,
      themeMode: "dark",
      themeStyle: "neon",
      streakThreshold: 90,
      strictMode: false,
      notificationsEnabled: false
    });

  await page.getByTestId(testIds.tabs.dashboard).click();
  await page.getByTestId(testIds.tabs.settings).click();
  await expect(page.getByTestId(testIds.settings.name)).toHaveValue("QA Captain");
  await expect(page.getByTestId(testIds.settings.timezone)).toHaveValue("America/Chicago");
});
