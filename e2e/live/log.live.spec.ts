import { test, expect } from "../helpers/liveHarness";

import { QA_PHOTO_URI } from "../../src/lib/e2eScenario";
import { getFieldBaseTestId, makeTestId, testIds } from "../../src/lib/testIds";
import { getLiveCredentials } from "./liveTestUtils";

test("live log screen exercises every field renderer and persists to Convex", async ({ page, app }) => {
  const { email, password } = getLiveCredentials();

  await app.goto("/Auth/SignIn");
  await app.signIn(email, password);
  await app.prepareScenario("blank");
  await app.setNextPhotoUri(QA_PHOTO_URI);

  await page.getByTestId(testIds.tabs.log).click();
  await expect(page.getByTestId(testIds.screen.log)).toBeVisible();

  await page.getByTestId(testIds.log.moduleAccordion("QA Coverage")).click();
  const qaField = (fieldId: string) => getFieldBaseTestId("QA Coverage", fieldId);
  const qaDurationHours = page.getByTestId(makeTestId(qaField("qa_duration"), "hours"));
  const qaDurationMinutes = page.getByTestId(makeTestId(qaField("qa_duration"), "minutes"));

  await app.step("fill every QA field through the live log form", async () => {
    await expect(qaDurationHours).toHaveValue("");
    await expect(qaDurationMinutes).toHaveValue("");

    await page.getByTestId(makeTestId(qaField("qa_number"), "input")).fill("42");
    await qaDurationHours.pressSequentially("1");
    await expect(qaDurationHours).toHaveValue("1");
    await qaDurationMinutes.pressSequentially("15");
    await expect(qaDurationMinutes).toHaveValue("15");
    await page.getByTestId(makeTestId(qaField("qa_boolean"), "yes")).click();
    await page.getByTestId(makeTestId(qaField("qa_rating"), "score", 4)).click();
    await page.getByTestId(makeTestId(qaField("qa_text"), "input")).fill("Live end-to-end note");
    await page.getByTestId(makeTestId(qaField("qa_counter"), "increment")).click();
    await page.getByTestId(makeTestId(qaField("qa_checklist"), "option", "alpha")).click();
    await page.getByTestId(makeTestId(qaField("qa_select"), "option", "green")).click();
    await page.getByTestId(makeTestId(qaField("qa_multi_select"), "option", "two")).click();
    await page.getByTestId(makeTestId(qaField("qa_time_of_day"), "input")).fill("06:45");
    await page.getByTestId(makeTestId(qaField("qa_photo"), "pick")).click();
    await page.getByTestId(makeTestId(qaField("qa_percentage"), "input")).fill("88");
  });

  await expect(page.getByTestId(testIds.log.saveIndicator)).toContainText("Saved");
  await app.checkpoint("live-log-after-qa-entry");

  await expect
    .poll(async () => {
      const state = await app.getAppState();
      const qaModule = state.modules.find((module) => module.name === "QA Coverage");
      const qaEntry = state.entries.find((entry) => entry.moduleId === qaModule?.id);

      return qaEntry
        ? {
            number: qaEntry.values.find((item) => item.fieldId === "qa_number")?.value,
            duration: qaEntry.values.find((item) => item.fieldId === "qa_duration")?.value,
            boolean: qaEntry.values.find((item) => item.fieldId === "qa_boolean")?.value,
            rating: qaEntry.values.find((item) => item.fieldId === "qa_rating")?.value,
            text: qaEntry.values.find((item) => item.fieldId === "qa_text")?.value,
            counter: qaEntry.values.find((item) => item.fieldId === "qa_counter")?.value,
            checklist: qaEntry.values.find((item) => item.fieldId === "qa_checklist")?.value,
            select: qaEntry.values.find((item) => item.fieldId === "qa_select")?.value,
            multiSelect: qaEntry.values.find((item) => item.fieldId === "qa_multi_select")?.value,
            timeOfDay: qaEntry.values.find((item) => item.fieldId === "qa_time_of_day")?.value,
            photoType: typeof qaEntry.values.find((item) => item.fieldId === "qa_photo")?.value,
            percentage: qaEntry.values.find((item) => item.fieldId === "qa_percentage")?.value
          }
        : null;
    })
    .toEqual({
      number: 42,
      duration: 75,
      boolean: true,
      rating: 4,
      text: "Live end-to-end note",
      counter: 1,
      checklist: ["Alpha"],
      select: "Green",
      multiSelect: ["Two"],
      timeOfDay: "06:45",
      photoType: "string",
      percentage: 88
    });
});

test("live log screen keeps built-in Fitness numeric and duration edits stable while typing", async ({ page, app }) => {
  const { email, password } = getLiveCredentials();

  await app.goto("/Auth/SignIn");
  await app.signIn(email, password);
  await app.prepareScenario("blank");

  await page.getByTestId(testIds.tabs.log).click();
  await expect(page.getByTestId(testIds.screen.log)).toBeVisible();

  await page.getByTestId(testIds.log.moduleAccordion("Fitness & Body")).click();
  const fitnessField = (fieldId: string) => getFieldBaseTestId("Fitness & Body", fieldId);
  const workoutDurationHours = page.getByTestId(makeTestId(fitnessField("workout_duration"), "hours"));
  const workoutDurationMinutes = page.getByTestId(makeTestId(fitnessField("workout_duration"), "minutes"));
  const dailyStepsInput = page.getByTestId(makeTestId(fitnessField("daily_steps"), "input"));
  const calorieIntakeInput = page.getByTestId(makeTestId(fitnessField("calorie_intake"), "input"));

  await app.step("type into the real built-in Fitness fields without snap-back", async () => {
    await expect(workoutDurationHours).toHaveValue("");
    await expect(workoutDurationMinutes).toHaveValue("");

    await page.getByTestId(makeTestId(fitnessField("workout_completed"), "yes")).click();
    await page.getByTestId(makeTestId(fitnessField("workout_type"), "option", "run")).click();

    await workoutDurationHours.pressSequentially("1");
    await expect(workoutDurationHours).toHaveValue("1");
    await expect(workoutDurationMinutes).toHaveValue("");

    await workoutDurationMinutes.pressSequentially("15");
    await expect(workoutDurationMinutes).toHaveValue("15");

    await dailyStepsInput.pressSequentially("8500");
    await expect(dailyStepsInput).toHaveValue("8500");

    await calorieIntakeInput.pressSequentially("2200");
    await expect(calorieIntakeInput).toHaveValue("2200");
  });

  await expect(page.getByTestId(testIds.log.saveIndicator)).toContainText("Saved");

  await expect
    .poll(async () => {
      const state = await app.getAppState();
      const fitnessModule = state.modules.find((module) => module.name === "Fitness & Body");
      const fitnessEntry = state.entries.find((entry) => entry.moduleId === fitnessModule?.id);
      return fitnessEntry
        ? {
            workoutCompleted: fitnessEntry.values.find((item) => item.fieldId === "workout_completed")?.value,
            workoutType: fitnessEntry.values.find((item) => item.fieldId === "workout_type")?.value,
            workoutDuration: fitnessEntry.values.find((item) => item.fieldId === "workout_duration")?.value,
            dailySteps: fitnessEntry.values.find((item) => item.fieldId === "daily_steps")?.value,
            calorieIntake: fitnessEntry.values.find((item) => item.fieldId === "calorie_intake")?.value
          }
        : null;
    })
    .toEqual({
      workoutCompleted: true,
      workoutType: "Run",
      workoutDuration: 75,
      dailySteps: 8500,
      calorieIntake: 2200
    });
});

test("live strict mode locks past dates until the setting is explicitly disabled", async ({ page, app }) => {
  const { email, password } = getLiveCredentials();

  await app.goto("/Auth/SignIn");
  await app.signIn(email, password);
  await app.prepareScenario("seeded");

  await page.getByTestId(testIds.tabs.log).click();
  await expect(page.getByTestId(testIds.screen.log)).toBeVisible();

  await expect(page.getByTestId(testIds.log.datePill("2026-03-25"))).toHaveAttribute("aria-disabled", "true");
});
