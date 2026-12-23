import { expect, test } from "@playwright/test";
import {
  emitAllLevels,
  emitLog,
  openDevToolsPanel,
  waitForLogCount,
  waitForPlaygroundReady,
} from "./helpers";

test.describe("DevTools Panel", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("./playground");
    await waitForPlaygroundReady(page);
  });

  test("opens the devtools panel", async ({ page }) => {
    await openDevToolsPanel(page);
    // Toolbar is inside TanStack DevTools shell — check via DOM dimensions
    await page.waitForFunction(
      () =>
        (document.querySelector("[data-testid='toolbar']")?.getBoundingClientRect().height ?? 0) >
        0,
      { timeout: 10_000 }
    );
  });

  test("the controls take two rows of the shell at its default height, with filters set", async ({
    page,
  }) => {
    await openDevToolsPanel(page);
    await emitAllLevels(page);
    await waitForLogCount(page, 7);
    const panel = page.getByTestId("logtape-devtools-panel");
    // Every level picked is the widest the first row gets: it adds the "clear" button.
    for (const level of ["trace", "debug", "info", "warning", "error", "fatal"]) {
      await panel.getByTestId(`level-toggle-${level}`).click();
    }
    await expect(panel.getByTitle("Show all levels")).toBeVisible();
    await panel.getByTestId("category-trigger").click();
    await page.getByRole("listbox").getByRole("option").first().click();
    await page.keyboard.press("Escape");
    await expect(panel.getByRole("button", { name: /^Remove /u })).toBeVisible();

    const heightOf = (testId: string) =>
      panel.getByTestId(testId).evaluate((el) => el.getBoundingClientRect().height);
    // Two rows of controls, and the rest of the panel is the list.
    expect(await heightOf("toolbar")).toBeLessThanOrEqual(80);
    expect(await heightOf("log-list")).toBeGreaterThan(await heightOf("toolbar"));
    // Nothing to scroll: every control is in view.
    const { clientHeight, scrollHeight } = await panel.evaluate((el) => ({
      clientHeight: el.clientHeight,
      scrollHeight: el.scrollHeight,
    }));
    expect(clientHeight).toBeGreaterThan(0);
    expect(scrollHeight).toBeLessThanOrEqual(clientHeight);
  });

  test("shows log list after opening", async ({ page }) => {
    await openDevToolsPanel(page);
    // The log list or empty state should exist in the DOM
    await page.waitForFunction(
      () =>
        document.querySelector("[data-testid='log-list']") !== null ||
        document.querySelector("[data-testid='log-list-empty']") !== null,
      { timeout: 10_000 }
    );
  });

  test("emitted logs appear in the panel", async ({ page }) => {
    await openDevToolsPanel(page);
    await emitAllLevels(page);
    // At least 6 user-emitted logs + 1 meta log
    const rows = page.locator("[data-testid='log-row']");
    await expect(rows).toHaveCount(7, { timeout: 10_000 });
  });

  test("logs still reach the panel after leaving the playground and coming back", async ({
    page,
  }) => {
    const header = page.locator("header");
    await openDevToolsPanel(page);
    await emitLog(page, "info");
    // LogTape logs its own configuration first.
    await waitForLogCount(page, 2);

    await header.getByRole("link", { name: "Changelog" }).click();
    await expect(page).toHaveURL(/\/changelog$/u);
    await header.getByRole("link", { name: "Playground" }).click();
    await waitForPlaygroundReady(page);
    await openDevToolsPanel(page);
    await emitLog(page, "info");

    await waitForLogCount(page, 3);
  });

  test("shows all level badges", async ({ page }) => {
    await openDevToolsPanel(page);
    await emitAllLevels(page);
    await waitForLogCount(page, 7);
    const body = page.locator("body");
    await expect(body).toContainText("TRC");
    await expect(body).toContainText("DBG");
    await expect(body).toContainText("INF");
    await expect(body).toContainText("WRN");
    await expect(body).toContainText("ERR");
    await expect(body).toContainText("FTL");
  });

  test("shows log count", async ({ page }) => {
    await openDevToolsPanel(page);
    await emitAllLevels(page);
    await waitForLogCount(page, 7);
    await expect(page.getByTestId("log-count")).toHaveText("7 logs");
    await expect(page.getByTestId("level-count-error")).toHaveText("1");
  });

  test("the panel follows the theme of the devtools", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await page.addInitScript(() => {
      localStorage.setItem("logtape-devtools:theme", "light");
    });
    await page.goto("./playground");
    await waitForPlaygroundReady(page);
    await openDevToolsPanel(page);
    const panel = page.getByTestId("logtape-devtools-panel");
    await expect(panel).toHaveAttribute("data-lt-theme", "light");
    await expect(panel).toHaveCSS("background-color", "rgb(249, 250, 251)");
  });

  test("the panel changes with the theme picked in the devtools' settings", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await page.goto("./playground");
    await waitForPlaygroundReady(page);
    await openDevToolsPanel(page);
    const panel = page.getByTestId("logtape-devtools-panel");
    await expect(panel).toHaveAttribute("data-lt-theme", "dark");

    await page
      .getByRole("button", { name: /settings/iu })
      .first()
      .click();
    await page
      .locator("select")
      .filter({ has: page.locator("option", { hasText: "Light" }) })
      .selectOption({ label: "Light" });
    await page.getByRole("button", { exact: true, name: "Plugins" }).click();

    await expect(panel).toHaveAttribute("data-lt-theme", "light");
  });
});
