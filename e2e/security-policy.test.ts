import { expect, type Page, type Response, test } from "@playwright/test";
import { emitAllLevels, openDevToolsPanel, waitForPlaygroundReady } from "./helpers";

const recordViolations = async (page: Page) => {
  await page.addInitScript(() => {
    const violations: string[] = [];
    Object.assign(window, { __cspViolations: violations });
    document.addEventListener("securitypolicyviolation", (event) => {
      violations.push(`${event.effectiveDirective} ${event.blockedURI}`);
    });
  });
};

const violations = (page: Page) =>
  page.evaluate(() => (window as unknown as { __cspViolations: string[] }).__cspViolations);

const expectPolicy = (response: Response | null) => {
  expect(response?.headers()["content-security-policy"] ?? "").toContain("script-src");
};

test.describe("Content Security Policy", () => {
  test.beforeEach(async ({ page }) => {
    await recordViolations(page);
  });

  test("docs page loads and highlights code without violations", async ({ page }) => {
    const response = await page.goto("./docs");
    expectPolicy(response);
    await expect(page.locator(".shiki").first()).toBeAttached({ timeout: 15_000 });
    expect(await violations(page)).toEqual([]);
  });

  test("playground and devtools panel run without violations", async ({ page }) => {
    const response = await page.goto("./playground");
    expectPolicy(response);
    await waitForPlaygroundReady(page);
    await openDevToolsPanel(page);
    await emitAllLevels(page);
    expect(await violations(page)).toEqual([]);
  });
});
