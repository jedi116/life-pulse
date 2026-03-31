import { test, expect } from "../helpers/liveHarness";

import { testIds } from "../../src/lib/testIds";
import { getLiveCredentials } from "./liveTestUtils";

test("live dashboard supports cadence switching, quick log, module detail, and log navigation", async ({ page, app }) => {
  const { email, password } = getLiveCredentials();

  await app.goto("/Auth/SignIn");
  await app.signIn(email, password);
  await app.prepareScenario("blank");

  await expect(page.getByTestId(testIds.screen.dashboard)).toBeVisible();

  await app.step("switch dashboard cadence", async () => {
    await page.getByTestId(testIds.dashboard.cadence("weekly")).click();
  });

  await app.step("quick log the workout boolean from the dashboard card", async () => {
    await page.getByTestId(testIds.dashboard.moduleQuickLog("Fitness & Body", "workout_completed")).click();
  });

  await expect
    .poll(async () => {
      const state = await app.getAppState();
      const fitnessModule = state.modules.find((module) => module.name === "Fitness & Body");
      const todayFitnessEntry = state.entries.find((entry) => entry.moduleId === fitnessModule?.id && entry.date === "2026-03-28");
      return todayFitnessEntry?.values.find((item) => item.fieldId === "workout_completed")?.value;
    })
    .toBe(true);

  await app.step("open module detail and jump to log today", async () => {
    await page.getByTestId(testIds.dashboard.moduleCard("Fitness & Body")).click();
    await expect(page.getByTestId(testIds.screen.moduleDetail)).toBeVisible();
    await page.getByTestId(testIds.moduleDetail.logToday).click();
  });

  await expect(page.getByTestId(testIds.screen.log)).toBeVisible();

  await app.step("return to module detail and open the module editor", async () => {
    await page.getByTestId(testIds.tabs.dashboard).click();
    await expect(page.getByTestId(testIds.screen.moduleDetail)).toBeVisible();
    await page.getByTestId(testIds.moduleDetail.editModule).click();
  });

  await expect(page.getByTestId(testIds.screen.moduleBuilderBasics)).toBeVisible();

  const state = await app.getAppState();
  expect(state.modules.some((module) => module.name === "Fitness & Body")).toBe(true);
});
