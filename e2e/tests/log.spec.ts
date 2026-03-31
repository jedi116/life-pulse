import { test, expect } from "../helpers/testHarness";

import { getFieldBaseTestId, makeTestId, testIds } from "../../src/lib/testIds";

test("log screen exercises all field renderers and persists changes", async ({ page, app }) => {
  await app.goto("/");
  await app.seedAuthenticated();

  await page.getByTestId(testIds.tabs.log).click();
  await expect(page.getByTestId(testIds.screen.log)).toBeVisible();

  await expect(page.getByTestId(testIds.log.moduleAccordion("Fitness & Body"))).toBeVisible();
  await expect(page.getByTestId(testIds.log.moduleAccordion("Knowledge & Skills"))).toBeVisible();
  await expect(page.getByTestId(testIds.log.moduleAccordion("Spiritual Life"))).toBeVisible();

  await page.getByTestId(testIds.log.moduleAccordion("QA Coverage")).click();
  const qaField = (fieldId: string) => getFieldBaseTestId("QA Coverage", fieldId);

  await app.step("fill QA module field coverage", async () => {
    await page.getByTestId(makeTestId(qaField("qa_number"), "input")).fill("42");
    await page.getByTestId(makeTestId(qaField("qa_duration"), "hours")).fill("1");
    await page.getByTestId(makeTestId(qaField("qa_duration"), "minutes")).fill("15");
    await page.getByTestId(makeTestId(qaField("qa_boolean"), "yes")).click();
    await page.getByTestId(makeTestId(qaField("qa_rating"), "score", 4)).click();
    await page.getByTestId(makeTestId(qaField("qa_text"), "input")).fill("End-to-end note");
    await page.getByTestId(makeTestId(qaField("qa_counter"), "increment")).click();
    await page.getByTestId(makeTestId(qaField("qa_checklist"), "option", "alpha")).click();
    await page.getByTestId(makeTestId(qaField("qa_select"), "option", "green")).click();
    await page.getByTestId(makeTestId(qaField("qa_multi_select"), "option", "two")).click();
    await page.getByTestId(makeTestId(qaField("qa_time_of_day"), "input")).fill("06:45");
    await page.getByTestId(makeTestId(qaField("qa_photo"), "pick")).click();
    await page.getByTestId(makeTestId(qaField("qa_percentage"), "input")).fill("88");
    await page.getByTestId(makeTestId(qaField("qa_percentage"), "preset", 100)).click();
  });

  await expect(page.getByTestId(testIds.log.saveIndicator)).toContainText("Saved");
  await app.checkpoint("log-after-field-coverage");

  const updatedState = await app.getAppState();
  const qaEntry = updatedState.entries.find((entry) => entry.moduleId === "module_qa_coverage_4" && entry.date === "2026-03-28");

  expect(qaEntry?.values.find((item) => item.fieldId === "qa_number")?.value).toBe(42);
  expect(qaEntry?.values.find((item) => item.fieldId === "qa_duration")?.value).toBe(75);
  expect(qaEntry?.values.find((item) => item.fieldId === "qa_boolean")?.value).toBe(true);
  expect(qaEntry?.values.find((item) => item.fieldId === "qa_rating")?.value).toBe(4);
  expect(qaEntry?.values.find((item) => item.fieldId === "qa_text")?.value).toBe("End-to-end note");
  expect(qaEntry?.values.find((item) => item.fieldId === "qa_counter")?.value).toBe(2);
  expect(qaEntry?.values.find((item) => item.fieldId === "qa_checklist")?.value).toEqual([]);
  expect(qaEntry?.values.find((item) => item.fieldId === "qa_select")?.value).toBe("Green");
  expect(qaEntry?.values.find((item) => item.fieldId === "qa_multi_select")?.value).toEqual(["One", "Three", "Two"]);
  expect(qaEntry?.values.find((item) => item.fieldId === "qa_time_of_day")?.value).toBe("06:45");
  expect(typeof qaEntry?.values.find((item) => item.fieldId === "qa_photo")?.value).toBe("string");
  expect(qaEntry?.values.find((item) => item.fieldId === "qa_percentage")?.value).toBe(100);
});

test("strict mode exposes locked dates in the current week", async ({ page, app }) => {
  await app.goto("/");
  await app.seedAuthenticated();

  await page.getByTestId(testIds.tabs.log).click();
  await expect(page.getByTestId(testIds.screen.log)).toBeVisible();

  await expect(page.getByTestId(testIds.log.datePill("2026-03-25"))).toHaveAttribute("aria-disabled", "true");
});
