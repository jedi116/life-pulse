import type { Page } from "@playwright/test";

import { test, expect } from "../helpers/testHarness";
import { copyModuleFixture, replaceModuleFixture } from "../fixtures/importFixtures";

import { testIds } from "../../src/lib/testIds";

async function openModuleManager(page: Page) {
  await page.getByTestId(testIds.tabs.settings).click();
  await page.getByTestId(testIds.settings.openModuleManager).click();
  await expect(page.getByTestId(testIds.screen.moduleManager)).toBeVisible();
}

test("import and export flows record artifacts and update modules", async ({ page, app }) => {
  await app.goto("/");
  await app.seedAuthenticated();
  await app.clearShareRecords();

  await openModuleManager(page);

  await app.step("export single module and all modules", async () => {
    await page.getByTestId(testIds.moduleManager.export("Fitness & Body")).click();
    await page.getByTestId(testIds.moduleManager.exportAll).click();
  });

  let shareRecords = await app.getShareRecords();
  expect(shareRecords).toHaveLength(2);
  expect(shareRecords[0]?.kind).toBe("module");
  expect(shareRecords[0]?.payload).toContain("Fitness & Body");
  expect(shareRecords[1]?.kind).toBe("bundle");

  await app.step("import fixture as copy", async () => {
    await app.setImportFixture(copyModuleFixture);
    await page.getByTestId(testIds.moduleManager.importConfig).click();
  });

  await expect(page.getByTestId(testIds.screen.importPreview)).toBeVisible();
  await page.getByTestId(testIds.importPreview.importCopy).click();

  await expect(page.getByTestId(testIds.screen.settings)).toBeVisible();
  await page.getByTestId(testIds.settings.openModuleManager).click();
  await expect(page.getByTestId(testIds.moduleManager.card("Fitness & Body (imported)"))).toBeVisible();

  await app.step("replace matching module from fixture", async () => {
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
