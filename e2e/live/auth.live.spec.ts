import { test, expect } from "../helpers/liveHarness";

import { testIds } from "../../src/lib/testIds";
import { getLiveCredentials } from "./liveTestUtils";

test("live auth signs in, resets to a clean account, signs out, and signs back in", async ({ page, app }) => {
  const { email, password } = getLiveCredentials();

  await app.goto("/Auth/SignIn");
  await app.signIn(email, password);
  await app.prepareScenario("blank");

  await expect(page.getByTestId(testIds.screen.dashboard)).toBeVisible();
  await expect(page.getByTestId(testIds.dashboard.lifeScore)).toContainText("0");
  await app.checkpoint("live-dashboard-clean-first-run");

  const cleanState = await app.getAppState();
  expect(cleanState.user?.email).toBe(email);
  expect(cleanState.modules).toHaveLength(4);
  expect(cleanState.entries).toHaveLength(0);

  await app.step("sign out through settings", async () => {
    await page.getByTestId(testIds.tabs.settings).click();
    await expect(page.getByTestId(testIds.screen.settings)).toBeVisible();
    await page.getByTestId(testIds.settings.signOut).click();
  });

  await expect(page.getByTestId(testIds.screen.authSignIn)).toBeVisible();

  await app.step("sign back in with the same live account", async () => {
    await app.signIn(email, password);
  });

  await expect(page.getByTestId(testIds.screen.dashboard)).toBeVisible();
});
