import { expect, test as base, type Page, type TestInfo } from "@playwright/test";

import type { LifePulseE2ERuntime, RecordedShare } from "../../src/lib/e2eRuntime";
import type { ImportFile, PersistedAppState } from "../../src/types";
import { testIds } from "../../src/lib/testIds";

const FIXED_NOW = "2026-03-28T14:00:00.000-04:00";
export const FIXED_DATE_KEY = "2026-03-28";

interface RunMeta {
  checkpoints: string[];
  consoleErrors: string[];
  consoleWarnings: string[];
  pageErrors: string[];
  requestFailures: string[];
  lastStep: string | null;
}

interface LiveHarness {
  goto: (path?: string) => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  prepareScenario: (scenario: "blank" | "seeded", anchorDate?: string) => Promise<void>;
  step: <T>(name: string, run: () => Promise<T>) => Promise<T>;
  checkpoint: (name: string) => Promise<void>;
  setImportFixture: (payload: ImportFile | null) => Promise<void>;
  setNextPhotoUri: (uri: string | null) => Promise<void>;
  setConfirmResponse: (actionId: string, choiceId: string) => Promise<void>;
  clearShareRecords: () => Promise<void>;
  getShareRecords: () => Promise<RecordedShare[]>;
  getAppState: () => Promise<PersistedAppState>;
}

function sanitizeName(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

async function waitForRuntime(page: Page) {
  await expect
    .poll(
      async () =>
        page.evaluate(() => {
          const runtime = (window as typeof window & { __LIFEPULSE_E2E__?: LifePulseE2ERuntime }).__LIFEPULSE_E2E__;
          return runtime ? runtime.mode : "missing";
        }),
      { timeout: 30000 }
    )
    .toBe("live");
}

async function markOnboardingSeen(page: Page) {
  await waitForRuntime(page);
  await page.evaluate(async () => {
    await (window as typeof window & { __LIFEPULSE_E2E__: LifePulseE2ERuntime }).__LIFEPULSE_E2E__.markAuthOnboardingSeen();
  });
}

async function attachMeta(testInfo: TestInfo, page: Page, meta: RunMeta) {
  await testInfo.attach("e2e-meta", {
    body: Buffer.from(
      JSON.stringify(
        {
          route: page.url(),
          ...meta
        },
        null,
        2
      )
    ),
    contentType: "application/json"
  });
}

export const test = base.extend<{ app: LiveHarness }>({
  page: async ({ page }, use) => {
    await page.addInitScript(
      ({ fixedNow }) => {
        const fixedTimestamp = new Date(fixedNow).valueOf();
        const NativeDate = Date;

        class MockDate extends NativeDate {
          constructor(...args: ConstructorParameters<DateConstructor>) {
            super(...(args.length === 0 ? [fixedTimestamp] : args));
          }

          static now() {
            return fixedTimestamp;
          }
        }

        Object.setPrototypeOf(MockDate, NativeDate);
        // @ts-expect-error test-only date shim
        window.Date = MockDate;
      },
      { fixedNow: FIXED_NOW }
    );

    await use(page);
  },
  app: async ({ page }, use, testInfo) => {
    const meta: RunMeta = {
      checkpoints: [],
      consoleErrors: [],
      consoleWarnings: [],
      pageErrors: [],
      requestFailures: [],
      lastStep: null
    };

    page.on("console", (message) => {
      if (message.type() === "error") {
        meta.consoleErrors.push(message.text());
      }

      if (message.type() === "warning") {
        meta.consoleWarnings.push(message.text());
      }
    });

    page.on("pageerror", (error) => {
      meta.pageErrors.push(error.message);
    });

    page.on("requestfailed", (request) => {
      const failure = request.failure();
      const errorText = failure?.errorText ?? "Unknown request failure";
      if (errorText === "net::ERR_ABORTED") {
        return;
      }

      meta.requestFailures.push(`${request.method()} ${request.url()} -> ${errorText}`);
    });

    const app: LiveHarness = {
      goto: async (path = "/") => {
        await page.goto(path);
        await waitForRuntime(page);
      },
      signIn: async (email, password) => {
        await page.goto("/");
        await waitForRuntime(page);
        await markOnboardingSeen(page);
        await page.goto("/Auth/SignIn");
        await waitForRuntime(page);

        const dashboard = page.getByTestId(testIds.screen.dashboard);
        if (await dashboard.isVisible().catch(() => false)) {
          return;
        }

        const signInScreen = page.getByTestId(testIds.screen.authSignIn);
        await expect(signInScreen).toBeVisible({ timeout: 15000 });

        const emailInputByTestId = page.getByTestId(testIds.auth.email);
        const passwordInputByTestId = page.getByTestId(testIds.auth.password);
        const emailInput = (await emailInputByTestId.isVisible().catch(() => false))
          ? emailInputByTestId
          : page.getByRole("textbox").first();
        const passwordInput = (await passwordInputByTestId.isVisible().catch(() => false))
          ? passwordInputByTestId
          : page.getByRole("textbox").nth(1);
        await expect(emailInput).toBeVisible();
        await expect(passwordInput).toBeVisible();
        await emailInput.fill(email);
        await passwordInput.fill(password);
        const submitByTestId = page.getByTestId(testIds.auth.submitSignIn);
        if (await submitByTestId.isVisible().catch(() => false)) {
          await submitByTestId.click();
        } else {
          await page.getByText("Sign in", { exact: true }).last().click();
        }
        await expect(dashboard).toBeVisible({ timeout: 30000 });
      },
      prepareScenario: async (scenario, anchorDate = FIXED_DATE_KEY) => {
        await waitForRuntime(page);
        await page.evaluate(
          async ({ nextScenario, nextAnchorDate }) => {
            await (window as typeof window & { __LIFEPULSE_E2E__: LifePulseE2ERuntime }).__LIFEPULSE_E2E__.prepareLiveScenario(
              nextScenario,
              nextAnchorDate
            );
          },
          { nextScenario: scenario, nextAnchorDate: anchorDate }
        );

        await page.goto("/DashboardTab/Dashboard");
        await waitForRuntime(page);
        await expect(page.getByTestId(testIds.screen.dashboard)).toBeVisible();
        await expect
          .poll(
            async () =>
              page.evaluate(() => {
                const runtime = (window as typeof window & { __LIFEPULSE_E2E__: LifePulseE2ERuntime }).__LIFEPULSE_E2E__;
                const state = runtime.getAppState();
                return {
                  moduleCount: state.modules.length,
                  entryCount: state.entries.length
                };
              }),
            { timeout: 30000 }
          )
          .toEqual({
            moduleCount: 4,
            entryCount: scenario === "blank" ? 0 : 28
          });
      },
      step: async (name, run) => {
        meta.lastStep = name;
        return run();
      },
      checkpoint: async (name) => {
        meta.lastStep = name;
        const checkpointPath = testInfo.outputPath(`checkpoint-${meta.checkpoints.length + 1}-${sanitizeName(name)}.png`);
        await page.screenshot({ path: checkpointPath, fullPage: true });
        meta.checkpoints.push(checkpointPath);
        await testInfo.attach(`checkpoint:${name}`, {
          path: checkpointPath,
          contentType: "image/png"
        });
      },
      setImportFixture: async (payload) => {
        await waitForRuntime(page);
        await page.evaluate(
          ({ nextPayload }) => {
            (window as typeof window & { __LIFEPULSE_E2E__: LifePulseE2ERuntime }).__LIFEPULSE_E2E__.setImportFixture(nextPayload);
          },
          { nextPayload: payload }
        );
      },
      setNextPhotoUri: async (uri) => {
        await waitForRuntime(page);
        await page.evaluate(
          ({ nextUri }) => {
            (window as typeof window & { __LIFEPULSE_E2E__: LifePulseE2ERuntime }).__LIFEPULSE_E2E__.setNextPhotoUri(nextUri);
          },
          { nextUri: uri }
        );
      },
      setConfirmResponse: async (actionId, choiceId) => {
        await waitForRuntime(page);
        await page.evaluate(
          ({ nextActionId, nextChoiceId }) => {
            (window as typeof window & { __LIFEPULSE_E2E__: LifePulseE2ERuntime }).__LIFEPULSE_E2E__.setConfirmResponse(
              nextActionId,
              nextChoiceId
            );
          },
          { nextActionId: actionId, nextChoiceId: choiceId }
        );
      },
      clearShareRecords: async () => {
        await waitForRuntime(page);
        await page.evaluate(() => {
          (window as typeof window & { __LIFEPULSE_E2E__: LifePulseE2ERuntime }).__LIFEPULSE_E2E__.clearShareRecords();
        });
      },
      getShareRecords: async () => {
        await waitForRuntime(page);
        return page.evaluate(() => {
          return (window as typeof window & { __LIFEPULSE_E2E__: LifePulseE2ERuntime }).__LIFEPULSE_E2E__.getShareRecords();
        });
      },
      getAppState: async () => {
        await waitForRuntime(page);
        return page.evaluate(() => {
          return (window as typeof window & { __LIFEPULSE_E2E__: LifePulseE2ERuntime }).__LIFEPULSE_E2E__.getAppState();
        });
      }
    };

    await use(app);

    await attachMeta(testInfo, page, meta);

    if (testInfo.errors.length === 0) {
      if (meta.consoleErrors.length > 0) {
        throw new Error(`Console errors detected:\n${meta.consoleErrors.join("\n")}`);
      }

      if (meta.pageErrors.length > 0) {
        throw new Error(`Page errors detected:\n${meta.pageErrors.join("\n")}`);
      }

      if (meta.requestFailures.length > 0) {
        throw new Error(`Failed requests detected:\n${meta.requestFailures.join("\n")}`);
      }
    }
  }
});

export { expect };
