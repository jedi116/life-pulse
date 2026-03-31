import { test, expect } from "../helpers/liveHarness";

import { testIds } from "../../src/lib/testIds";
import { getLiveCredentials, openModuleManager } from "./liveTestUtils";

async function createFocusSprintModule(page: import("@playwright/test").Page) {
  await page.getByTestId(testIds.moduleManager.createModule).click();
  await expect(page.getByTestId(testIds.screen.moduleBuilderBasics)).toBeVisible();

  await page.getByTestId(testIds.builder.basics.name).fill("Focus Sprint");
  await page.getByTestId(testIds.builder.basics.icon).fill("🎯");
  await page.getByTestId(testIds.builder.basics.description).fill("Deep work focus module");
  await page.getByTestId(testIds.builder.basics.weight(7)).click();
  await page.getByTestId(testIds.builder.basics.next).click();

  await expect(page.getByTestId(testIds.screen.moduleBuilderFields)).toBeVisible();
  await page.getByTestId(testIds.builder.fields.label).fill("Focus Score");
  await page.getByTestId(testIds.builder.fields.id).fill("focus_score");
  await page.getByTestId(testIds.builder.fields.type("percentage")).click();
  await page.getByTestId(testIds.builder.fields.unit).fill("%");
  await page.getByTestId(testIds.builder.fields.placeholder).fill("0-100");
  await page.getByTestId(testIds.builder.fields.required).click();
  await page.getByTestId(testIds.builder.fields.save).click();
  await page.getByTestId(testIds.builder.fields.next).click();

  await expect(page.getByTestId(testIds.screen.moduleBuilderGoals)).toBeVisible();
  await page.getByTestId(testIds.builder.goals.field("focus_score")).click();
  await page.getByTestId(testIds.builder.goals.operator("gte")).click();
  await page.getByTestId(testIds.builder.goals.target).fill("80");
  await page.getByTestId(testIds.builder.goals.label).fill("Hit 80% focus");
  await page.getByTestId(testIds.builder.goals.save).click();
  await page.getByTestId(testIds.builder.goals.next).click();

  await expect(page.getByTestId(testIds.screen.moduleBuilderReminders)).toBeVisible();
  await page.getByTestId(testIds.builder.reminders.time).fill("08:30");
  await page.getByTestId(testIds.builder.reminders.day(1)).click();
  await page.getByTestId(testIds.builder.reminders.message).fill("Stay focused");
  await page.getByTestId(testIds.builder.reminders.save).click();
  await page.getByTestId(testIds.builder.reminders.next).click();

  await expect(page.getByTestId(testIds.screen.moduleBuilderReview)).toBeVisible();
  await page.getByTestId(testIds.builder.review.save).click();
}

test("live module manager creates, edits, reorders, toggles, and deletes a module", async ({ page, app }) => {
  const { email, password } = getLiveCredentials();

  await app.goto("/Auth/SignIn");
  await app.signIn(email, password);
  await app.prepareScenario("blank");

  await openModuleManager(page);
  await createFocusSprintModule(page);

  await expect(page.getByTestId(testIds.moduleManager.card("Focus Sprint"))).toBeVisible();

  await app.step("edit the new module", async () => {
    await page.getByTestId(testIds.moduleManager.edit("Focus Sprint")).click();
    await expect(page.getByTestId(testIds.screen.moduleBuilderBasics)).toBeVisible();
    await page.getByTestId(testIds.builder.basics.description).fill("Updated deep work module");
    await page.getByTestId(testIds.builder.basics.next).click();
    await page.getByTestId(testIds.builder.fields.next).click();
    await page.getByTestId(testIds.builder.goals.next).click();
    await page.getByTestId(testIds.builder.reminders.next).click();
    await page.getByTestId(testIds.builder.review.save).click();
  });

  await expect
    .poll(async () => (await app.getAppState()).modules.find((module) => module.name === "Focus Sprint")?.description)
    .toBe("Updated deep work module");

  await app.step("toggle active state and reorder", async () => {
    await page.getByTestId(testIds.moduleManager.toggle("Focus Sprint")).click();
    await expect
      .poll(async () => (await app.getAppState()).modules.find((module) => module.name === "Focus Sprint")?.isActive)
      .toBe(false);
    await page.getByTestId(testIds.moduleManager.toggle("Focus Sprint")).click();
    await expect
      .poll(async () => (await app.getAppState()).modules.find((module) => module.name === "Focus Sprint")?.isActive)
      .toBe(true);
    await page.getByTestId(testIds.moduleManager.up("Focus Sprint")).click();
  });

  const stateAfterReorder = await app.getAppState();
  expect(stateAfterReorder.modules.find((module) => module.name === "Focus Sprint")?.isActive).toBe(true);

  await app.step("hard delete the temporary module", async () => {
    await app.setConfirmResponse(testIds.confirm.moduleDelete("Focus Sprint"), "delete_permanently");
    await page.getByTestId(testIds.moduleManager.delete("Focus Sprint")).click();
  });

  await expect(page.getByTestId(testIds.moduleManager.card("Focus Sprint"))).not.toBeVisible();
});
