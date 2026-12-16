import type { Locator } from "@playwright/test";
import { expect, test } from "@playwright/test";
import axe from "axe-core";

import { WCAG_RULES } from "../packages/core/.storybook/accessibility-rules";
import {
  clickInDevTools,
  emitAllLevels,
  fillInDevTools,
  openDevToolsPanel,
  waitForLogCount,
  waitForPlaygroundReady,
} from "./helpers";

/** One line per failing element under `scope`, so a failure reads as what to fix. */
const axeFailures = (scope: Locator): Promise<string[]> =>
  scope.evaluate(async (root, rules) => {
    const results = await (globalThis as unknown as { axe: typeof import("axe-core") }).axe.run(
      root,
      rules
    );
    return results.violations.flatMap((violation) =>
      violation.nodes.map((node) => {
        const measured = [...node.any, ...node.all, ...node.none].map((check) => check.message);
        return `${violation.id} at ${node.target.join(" ")}: ${measured.join(" ") || violation.help}`;
      })
    );
  }, WCAG_RULES);

const SITE_PAGES = [
  "./",
  "./playground",
  "./changelog",
  "./changelog/website",
  "./developers",
  "./about",
  "./contact",
  "./privacy",
  // The deployed site answers an unknown address with the static 404.html,
  // the dev server with the app's own not-found page. Both are checked.
  "./no-such-page",
  "./404.html",
];

// The site has a light and a dark theme, and a colour that passes in one can fail in the other.
for (const theme of ["dark", "light"] as const) {
  test.describe(`Site accessibility in the ${theme} theme`, () => {
    test.beforeEach(async ({ page }) => {
      await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" });
      await page.addInitScript((value) => {
        localStorage.setItem("logtape-devtools:theme", value);
      }, theme);
    });

    for (const path of SITE_PAGES) {
      test(`${path} passes axe`, async ({ page }) => {
        await page.goto(path);
        await page.waitForLoadState("networkidle");
        if (path === "./") {
          // The code blocks are highlighted after the page renders.
          await expect(page.locator("pre.shiki").first()).toBeAttached();
        }
        await page.evaluate(axe.source);

        expect(await axeFailures(page.locator("body"))).toStrictEqual([]);
      });
    }
  });
}

// The stories check every state of the panel on its own. This checks the panel where it
// runs: inside the devtools, on a page with its own styles.
test.describe("Accessibility", () => {
  test("the open panel passes axe with logs, an open row, filters and no controls", async ({
    page,
  }) => {
    // A toggle fades between its on and off colours. Mid-fade it has neither, and axe
    // would measure that. The panel turns its transitions off under reduced motion.
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("./playground");
    await waitForPlaygroundReady(page);
    await openDevToolsPanel(page);
    await emitAllLevels(page);
    await waitForLogCount(page, 7);
    await page.evaluate(axe.source);
    const panel = page.getByTestId("logtape-devtools-panel");

    expect(await axeFailures(panel)).toStrictEqual([]);

    await clickInDevTools(page, "[data-testid='log-row']");
    await expect(panel.getByTestId("log-detail")).toBeAttached();
    expect(await axeFailures(panel)).toStrictEqual([]);

    await clickInDevTools(page, "[data-testid='level-toggle-error']");
    await waitForLogCount(page, 1);
    expect(await axeFailures(panel)).toStrictEqual([]);

    await fillInDevTools(page, "[data-testid='search-input']", "no-log-says-this");
    await expect(panel.getByTestId("log-list-empty")).toHaveText("No logs match the filters");
    expect(await axeFailures(panel)).toStrictEqual([]);

    // The category list is drawn outside the panel, so it is checked on its own.
    await clickInDevTools(page, "[data-testid='category-trigger']");
    await expect(page.getByRole("listbox")).toBeVisible();
    expect(await axeFailures(page.locator("[data-lt-popup]"))).toStrictEqual([]);
    expect(await axeFailures(panel)).toStrictEqual([]);
    await page.keyboard.press("Escape");
    await expect(page.getByRole("listbox")).toBeHidden();

    await clickInDevTools(page, "[data-testid='logtape-devtools-panel'] [aria-expanded='true']");
    await expect(panel.getByTitle("Expand sidebar")).toBeAttached();
    expect(await axeFailures(panel)).toStrictEqual([]);
  });

  test("Tab moves through the panel and past the category button", async ({ page }) => {
    await page.goto("./playground");
    await waitForPlaygroundReady(page);
    await openDevToolsPanel(page);
    await emitAllLevels(page);
    await waitForLogCount(page, 7);
    const panel = page.getByTestId("logtape-devtools-panel");

    await panel.getByTestId("level-toggle-fatal").focus();
    await page.keyboard.press("Tab");
    await expect(panel.getByTestId("search-input")).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(panel.getByTestId("category-trigger")).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(panel.getByRole("button", { name: "Hide controls" })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(panel.getByTestId("log-row").first()).toBeFocused();
  });

  test("the category list opens from the keyboard, hides nothing, and Tab leaves it", async ({
    page,
  }) => {
    await page.goto("./playground");
    await waitForPlaygroundReady(page);
    await openDevToolsPanel(page);
    await emitAllLevels(page);
    await waitForLogCount(page, 7);
    const panel = page.getByTestId("logtape-devtools-panel");

    await panel.getByTestId("category-trigger").focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("listbox")).toBeVisible();
    await expect(page.getByTestId("category-input")).toBeFocused();

    // By role: Playwright leaves out what assistive technology cannot reach.
    await expect(panel.getByRole("textbox", { name: "Search logs" })).toBeVisible();
    await expect(panel.getByRole("button", { name: "Pause" })).toBeVisible();
    await expect(panel.getByTestId("log-row").first()).toBeVisible();

    await page.keyboard.press("Tab");
    await expect(page.getByRole("listbox")).toBeHidden();
    await expect(panel.getByRole("button", { name: "Hide controls" })).toBeFocused();
  });
});
