import { test, expect } from "../helpers/testHarness";

import { testIds } from "../../src/lib/testIds";

test("trends supports cadence, periods, and field detail navigation", async ({ page, app }) => {
  await app.goto("/");
  await app.seedAuthenticated();

  await page.getByTestId(testIds.tabs.trends).click();
  await expect(page.getByTestId(testIds.screen.trends)).toBeVisible();

  await app.step("switch trends cadence and period", async () => {
    await page.getByTestId(testIds.trends.cadence("weekly")).click();
    await page.getByTestId(testIds.trends.period("quarter")).click();
  });

  await app.step("open QA field trend", async () => {
    await page.getByTestId(testIds.trends.fieldChip("QA Coverage", "qa_percentage")).click();
  });

  await expect(page.getByTestId(testIds.screen.fieldTrend)).toBeVisible();
  await page.getByTestId("seg.field_trend.period.year").click();
  await expect(page.getByText("Snapshot")).toBeVisible();
});
