import { test, expect } from "../helpers/liveHarness";
import { copyModuleFixture, replaceModuleFixture } from "../fixtures/importFixtures";

import { testIds } from "../../src/lib/testIds";
import { getLiveCredentials, openModuleManager } from "./liveTestUtils";

test("live import and export flows use the real app state and adapter artifacts", async ({ page, app }) => {
  const { email, password } = getLiveCredentials();

  await app.goto("/Auth/SignIn");
  await app.signIn(email, password);
  await app.prepareScenario("seeded");
  await app.clearShareRecords();

  await openModuleManager(page);

  await app.step("export a single module and the full bundle", async () => {
    await page.getByTestId(testIds.moduleManager.export("Fitness & Body")).click();
    await page.getByTestId(testIds.moduleManager.exportAll).click();
  });

  let shareRecords = await app.getShareRecords();
  expect(shareRecords).toHaveLength(2);
  expect(shareRecords[0]?.kind).toBe("module");
  expect(shareRecords[0]?.payload).toContain("Fitness & Body");
  expect(shareRecords[1]?.kind).toBe("bundle");

  await app.step("import a module fixture as a copy", async () => {
    await app.setImportFixture(copyModuleFixture);
    await page.getByTestId(testIds.moduleManager.importConfig).click();
  });

  await expect(page.getByTestId(testIds.screen.importPreview)).toBeVisible();
  await page.getByTestId(testIds.importPreview.importCopy).click();
  await expect(page.getByTestId(testIds.screen.settings)).toBeVisible();
  await page.getByTestId(testIds.settings.openModuleManager).click();
  await expect(page.getByTestId(testIds.moduleManager.card("Fitness & Body (imported)"))).toBeVisible();

  await app.step("replace the QA module from an import fixture", async () => {
    await app.setImportFixture(replaceModuleFixture);
    await page.getByTestId(testIds.moduleManager.importConfig).click();
  });

  await expect(page.getByTestId(testIds.screen.importPreview)).toBeVisible();
  await page.getByTestId(testIds.importPreview.replaceMatching).click();
  await expect(page.getByTestId(testIds.screen.settings)).toBeVisible();
  await page.getByTestId(testIds.settings.openModuleManager).click();

  await app.clearShareRecords();
  await page.getByTestId(testIds.moduleManager.export("QA Coverage")).click();
  shareRecords = await app.getShareRecords();
  expect(shareRecords).toHaveLength(1);
  expect(shareRecords[0]?.payload).toContain("Replacement QA module from import.");
});
