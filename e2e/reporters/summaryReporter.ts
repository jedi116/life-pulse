import fs from "node:fs";
import path from "node:path";

import type { Reporter, TestCase, TestResult } from "@playwright/test/reporter";

interface AttachedMeta {
  route?: string;
  checkpoints?: string[];
  consoleErrors?: string[];
  consoleWarnings?: string[];
  pageErrors?: string[];
  requestFailures?: string[];
  lastStep?: string | null;
}

interface TestSummary {
  title: string;
  project: string;
  status: TestResult["status"];
  duration: number;
  route?: string;
  lastStep?: string | null;
  error?: string;
  screenshotPath?: string;
  tracePath?: string;
  consoleErrors: string[];
  consoleWarnings: string[];
  pageErrors: string[];
  requestFailures: string[];
}

function readMeta(result: TestResult): AttachedMeta {
  const attachment = result.attachments.find((item) => item.name === "e2e-meta");
  if (!attachment) {
    return {};
  }

  if (attachment.body) {
    return JSON.parse(attachment.body.toString("utf8")) as AttachedMeta;
  }

  if (attachment.path && fs.existsSync(attachment.path)) {
    return JSON.parse(fs.readFileSync(attachment.path, "utf8")) as AttachedMeta;
  }

  return {};
}

function firstPath(result: TestResult, name: string) {
  return result.attachments.find((item) => item.name === name)?.path;
}

function collectError(result: TestResult) {
  return result.errors.map((error) => error.message).filter(Boolean).join("\n\n");
}

export default class SummaryReporter implements Reporter {
  private readonly tests: TestSummary[] = [];
  private readonly artifactRoot = process.env.LIFEPULSE_E2E_ARTIFACT_ROOT
    ? path.resolve(process.env.LIFEPULSE_E2E_ARTIFACT_ROOT)
    : path.resolve(__dirname, "..", "artifacts", "latest");

  onTestEnd(test: TestCase, result: TestResult) {
    const meta = readMeta(result);
    const screenshotPath = firstPath(result, "screenshot");
    const tracePath = firstPath(result, "trace");

    this.tests.push({
      title: test.titlePath().slice(1).join(" > "),
      project: test.parent.project()?.name ?? "unknown",
      status: result.status,
      duration: result.duration,
      route: meta.route,
      lastStep: meta.lastStep,
      error: collectError(result) || undefined,
      screenshotPath,
      tracePath,
      consoleErrors: meta.consoleErrors ?? [],
      consoleWarnings: meta.consoleWarnings ?? [],
      pageErrors: meta.pageErrors ?? [],
      requestFailures: meta.requestFailures ?? []
    });
  }

  async onEnd() {
    fs.mkdirSync(this.artifactRoot, { recursive: true });

    const passed = this.tests.filter((test) => test.status === "passed").length;
    const failedTests = this.tests.filter((test) => test.status !== "passed");
    const totalWarnings = this.tests.reduce((sum, test) => sum + test.consoleWarnings.length, 0);

    const summaryJson = {
      generatedAt: new Date().toISOString(),
      total: this.tests.length,
      passed,
      failed: failedTests.length,
      warningCount: totalWarnings,
      tests: this.tests
    };

    const summaryMd = [
      "# LifePulse E2E Summary",
      "",
      `- Total: ${this.tests.length}`,
      `- Passed: ${passed}`,
      `- Failed: ${failedTests.length}`,
      `- Console warnings recorded: ${totalWarnings}`,
      ""
    ];

    if (failedTests.length === 0) {
      summaryMd.push("All tests passed.");
    } else {
      summaryMd.push("## Failures", "");
      failedTests.forEach((test) => {
        summaryMd.push(`### ${test.title}`);
        summaryMd.push(`- Project: ${test.project}`);
        summaryMd.push(`- Route: ${test.route ?? "unknown"}`);
        summaryMd.push(`- Last step: ${test.lastStep ?? "unknown"}`);
        summaryMd.push(`- Error: ${test.error ?? "unknown"}`);
        if (test.screenshotPath) {
          summaryMd.push(`- Screenshot: ${test.screenshotPath}`);
        }
        if (test.tracePath) {
          summaryMd.push(`- Trace: ${test.tracePath}`);
        }
        if (test.consoleErrors.length > 0) {
          summaryMd.push(`- Console errors: ${test.consoleErrors.join(" | ")}`);
        }
        if (test.pageErrors.length > 0) {
          summaryMd.push(`- Page errors: ${test.pageErrors.join(" | ")}`);
        }
        if (test.requestFailures.length > 0) {
          summaryMd.push(`- Failed requests: ${test.requestFailures.join(" | ")}`);
        }
        summaryMd.push("");
      });
    }

    fs.writeFileSync(path.resolve(this.artifactRoot, "summary.json"), JSON.stringify(summaryJson, null, 2));
    fs.writeFileSync(path.resolve(this.artifactRoot, "summary.md"), `${summaryMd.join("\n")}\n`);

    console.log(
      `[LifePulse e2e] total=${this.tests.length} passed=${passed} failed=${failedTests.length} warnings=${totalWarnings}`
    );
  }
}
