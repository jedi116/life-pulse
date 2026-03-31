import { test, expect } from "../helpers/testHarness";

import { testIds } from "../../src/lib/testIds";

test("auth flow signs up, signs out, and signs back in", async ({ page, app }) => {
  await app.goto("/");
  await app.resetToAnonymous();
  await app.goto("/");

  await expect(page.getByTestId(testIds.screen.authOnboarding)).toBeVisible();
  await app.checkpoint("auth-onboarding");

  await app.step("walk through onboarding", async () => {
    await page.getByTestId(testIds.auth.onboardingNext).click();
    await page.getByTestId(testIds.auth.onboardingNext).click();
    await page.getByTestId(testIds.auth.onboardingCreateAccount).click();
  });

  const signUpScreen = page.getByTestId(testIds.screen.authSignUp);
  await expect(signUpScreen).toBeVisible();

  await app.step("create a local account", async () => {
    await signUpScreen.getByTestId(testIds.auth.name).fill("E2E Builder");
    await signUpScreen.getByTestId(testIds.auth.email).fill("e2e@lifepulse.app");
    await signUpScreen.getByTestId(testIds.auth.password).fill("password123");
    await signUpScreen.getByTestId(testIds.auth.submitSignUp).click();
  });

  await expect(page.getByTestId(testIds.screen.dashboard)).toBeVisible();
  await app.checkpoint("dashboard-after-sign-up");

  const createdState = await app.getAppState();
  expect(createdState.user?.email).toBe("e2e@lifepulse.app");
  expect(createdState.modules).toHaveLength(3);

  await app.step("sign out through settings", async () => {
    await page.getByTestId(testIds.tabs.settings).click();
    await expect(page.getByTestId(testIds.screen.settings)).toBeVisible();
    await page.getByTestId(testIds.settings.signOut).click();
  });

  const signInScreen = page.getByTestId(testIds.screen.authSignIn);
  await expect(signInScreen).toBeVisible();

  await app.step("sign back in with the same local account", async () => {
    await signInScreen.getByTestId(testIds.auth.email).fill("e2e@lifepulse.app");
    await signInScreen.getByTestId(testIds.auth.password).fill("password123");
    await signInScreen.getByTestId(testIds.auth.submitSignIn).click();
  });

  await expect(page.getByTestId(testIds.screen.dashboard)).toBeVisible();
});
