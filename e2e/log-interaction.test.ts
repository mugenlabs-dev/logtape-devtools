import { expect, test } from "@playwright/test";
import {
  clickInDevTools,
  emitAllLevels,
  emitLog,
  openDevToolsPanel,
  waitForLogCount,
  waitForPlaygroundReady,
} from "./helpers";

test.describe("Log Interaction", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("./playground");
    await waitForPlaygroundReady(page);
    await openDevToolsPanel(page);
    await emitAllLevels(page);
    await waitForLogCount(page, 7);
  });

  test("clicking a log row opens its record beside the list", async ({ page }) => {
    await clickInDevTools(page, "[data-testid='log-row']");
    const detail = page.getByTestId("log-detail");
    await expect(detail).toBeVisible({ timeout: 5000 });
    await expect(page.getByTestId("log-list")).toBeVisible();
    const row = page.getByTestId("log-row").first();
    await expect(row).toHaveAttribute("aria-expanded", "true");
    await expect(row).toHaveAttribute("aria-controls", (await detail.getAttribute("id")) ?? "");
  });

  test("closing the record gives the focus back to its row", async ({ page }) => {
    await clickInDevTools(page, "[data-testid='log-row']");
    await page.getByRole("button", { name: "Close log details" }).click();
    await expect(page.getByTestId("log-detail")).toHaveCount(0);
    await expect(page.getByTestId("log-row").first()).toBeFocused();
  });

  test("the record stays open while a filter hides its row", async ({ page }) => {
    await clickInDevTools(page, "[data-testid='log-row']");
    const detail = page.getByTestId("log-detail");
    const text = (await detail.textContent()) ?? "";
    await clickInDevTools(page, "[data-testid='level-toggle-fatal']");
    await waitForLogCount(page, 1);
    await expect(detail).toHaveText(text);
    await page.getByRole("button", { name: "Close log details" }).click();
    await expect(detail).toHaveCount(0);
  });

  test("in a narrow window the record takes the list's place", async ({ page }) => {
    await page.setViewportSize({ height: 800, width: 480 });
    // The controls are compact here, and leave the panel to the logs.
    const toolbar = await page.getByTestId("toolbar").boundingBox();
    expect(toolbar?.height).toBeLessThanOrEqual(90);
    await clickInDevTools(page, "[data-testid='log-row']");
    await expect(page.getByTestId("log-detail")).toBeVisible({ timeout: 5000 });
    await expect(page.getByTestId("toolbar")).toBeHidden();
    await page.getByTestId("back-to-list").click();
    await expect(page.getByTestId("log-detail")).toHaveCount(0);
    await expect(page.getByTestId("toolbar")).toBeVisible();
  });

  test("clicking the open row closes its record", async ({ page }) => {
    await clickInDevTools(page, "[data-testid='log-row']");
    await page.waitForFunction(
      () => document.querySelector("[data-testid='log-detail']") !== null,
      { timeout: 5000 }
    );
    await clickInDevTools(page, "[data-testid='log-row']");
    await expect(page.locator("[data-testid='log-detail']")).toHaveCount(0, { timeout: 3000 });
  });

  test("pause stops showing new logs", async ({ page }) => {
    await clickInDevTools(page, "button[title='Pause live updates']");
    await page.waitForFunction(
      () => {
        const buttons = document.querySelectorAll("button");
        return Array.from(buttons).some((b) => b.textContent?.includes("Resume"));
      },
      { timeout: 5000 }
    );

    const countWhilePaused = await page.locator("[data-testid='log-row']").count();
    await emitLog(page, "info");
    await emitLog(page, "error");
    // Two extra emissions would appear within this window if Pause were still subscribed.
    await page.evaluate(() => new Promise<void>((resolve) => window.setTimeout(resolve, 400)));
    await expect(page.locator("[data-testid='log-row']")).toHaveCount(countWhilePaused);

    await clickInDevTools(page, "button[title='Resume live updates']");
    await expect(page.locator("[data-testid='log-row']")).toHaveCount(countWhilePaused + 2, {
      timeout: 5000,
    });
  });

  test("clear removes all logs", async ({ page }) => {
    await clickInDevTools(page, "button[title='Clear all logs']");
    await page.waitForFunction(
      () => document.querySelector("[data-testid='log-list-empty']") !== null,
      { timeout: 5000 }
    );
  });
});
