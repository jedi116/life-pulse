import { test, expect } from "../helpers/testHarness";

import { testIds } from "../../src/lib/testIds";

test("dashboard supports quick log and module detail navigation", async ({ page, app }) => {
  await app.goto("/");
  await app.seedAuthenticated();

  await expect(page.getByTestId(testIds.screen.dashboard)).toBeVisible();
  await app.checkpoint("seeded-dashboard");

  await app.step("switch dashboard cadence", async () => {
    await page.getByTestId(testIds.dashboard.cadence("weekly")).click();
  });

  await app.step("toggle quick log state", async () => {
    await page.getByTestId(testIds.dashboard.moduleQuickLog("Fitness & Body", "workout_completed")).click();
  });

  const stateAfterQuickLog = await app.getAppState();
  const todayFitnessEntry = stateAfterQuickLog.entries.find(
    (entry) => entry.moduleId === "module_fitness_body_1" && entry.date === "2026-03-28"
  );
  expect(todayFitnessEntry?.values.find((item) => item.fieldId === "workout_completed")?.value).toBe(false);

  await app.step("open module detail", async () => {
    await page.getByTestId(testIds.dashboard.moduleCard("Fitness & Body")).click();
  });

  await expect(page.getByTestId(testIds.screen.moduleDetail)).toBeVisible();

  await app.step("jump from detail to log today", async () => {
    await page.getByTestId(testIds.moduleDetail.logToday).click();
  });

  await expect(page.getByTestId(testIds.screen.log)).toBeVisible();

  await app.step("jump from module detail to module editor", async () => {
    await page.getByTestId(testIds.tabs.dashboard).click();
    await expect(page.getByTestId(testIds.screen.moduleDetail)).toBeVisible();
    await page.getByTestId(testIds.moduleDetail.editModule).click();
  });

  await expect(page.getByTestId(testIds.screen.moduleBuilderBasics)).toBeVisible();
});
