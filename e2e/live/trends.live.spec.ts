import { test, expect } from "../helpers/liveHarness";

import { testIds } from "../../src/lib/testIds";
import { getLiveCredentials } from "./liveTestUtils";

test("live trends covers cadence switches, period switches, and field detail views", async ({ page, app }) => {
  const { email, password } = getLiveCredentials();

  await app.goto("/Auth/SignIn");
  await app.signIn(email, password);
  await app.prepareScenario("seeded");

  await page.getByTestId(testIds.tabs.trends).click();
  await expect(page.getByTestId(testIds.screen.trends)).toBeVisible();

  await app.step("switch trends cadence and period", async () => {
    await page.getByTestId(testIds.trends.cadence("weekly")).click();
    await page.getByTestId(testIds.trends.period("quarter")).click();
    await page.getByTestId(testIds.trends.period("year")).click();
    await page.getByTestId(testIds.trends.cadence("daily")).click();
  });

  await app.step("open field detail for the QA percentage field", async () => {
    await page.getByTestId(testIds.trends.fieldChip("QA Coverage", "qa_percentage")).click();
  });

  await expect(page.getByTestId(testIds.screen.fieldTrend)).toBeVisible();
  await page.getByTestId("seg.field_trend.period.year").click();
  await expect(page.getByText("Snapshot")).toBeVisible();
});
