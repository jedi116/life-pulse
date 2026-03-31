import { expect, test as base, type Page, type TestInfo } from "@playwright/test";

import type { LifePulseE2ERuntime, RecordedShare } from "../../src/lib/e2eRuntime";
import type { ImportFile, PersistedAppState } from "../../src/types";

const FIXED_NOW = "2026-03-28T14:00:00.000-04:00";

interface RunMeta {
  checkpoints: string[];
  consoleErrors: string[];
  consoleWarnings: string[];
  pageErrors: string[];
  requestFailures: string[];
  lastStep: string | null;
}

interface AppHarness {
  goto: (path?: string) => Promise<void>;
  step: <T>(name: string, run: () => Promise<T>) => Promise<T>;
  checkpoint: (name: string) => Promise<void>;
  resetToAnonymous: () => Promise<void>;
  seedAuthenticated: () => Promise<void>;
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
        page.evaluate(
          () => Boolean((window as typeof window & { __LIFEPULSE_E2E__?: LifePulseE2ERuntime }).__LIFEPULSE_E2E__)
        ),
      {
        timeout: 30000
      }
    )
    .toBe(true);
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

export const test = base.extend<{ app: AppHarness }>({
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

    const app: AppHarness = {
      goto: async (path = "/") => {
        await page.goto(path);
        await waitForRuntime(page);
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
      resetToAnonymous: async () => {
        await waitForRuntime(page);
        await page.evaluate(async () => {
          await (window as typeof window & { __LIFEPULSE_E2E__: LifePulseE2ERuntime }).__LIFEPULSE_E2E__.resetAppState();
        });
      },
      seedAuthenticated: async () => {
        await waitForRuntime(page);
        await page.evaluate(async () => {
          await (window as typeof window & { __LIFEPULSE_E2E__: LifePulseE2ERuntime }).__LIFEPULSE_E2E__.seedAuthenticatedScenario();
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
            (window as typeof window & { __LIFEPULSE_E2E__: LifePulseE2ERuntime }).__LIFEPULSE_E2E__.setConfirmResponse(nextActionId, nextChoiceId);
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

export { expect, FIXED_NOW };
