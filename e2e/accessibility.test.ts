import { expect, type Locator, test } from "@playwright/test";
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

/** One line per failing element of the panel, so a failure reads as what to fix. */
const panelFailures = (panel: Locator): Promise<string[]> =>
  panel.evaluate(async (root, rules) => {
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

// The stories check every state of the panel on its own. This checks the panel where it
// runs: inside the devtools, on a page with its own styles.
test.describe("Accessibility", () => {
  test("the open panel passes axe with logs, an open row, filters and no controls", async ({
    page,
  }) => {
    await page.goto("./playground");
    await waitForPlaygroundReady(page);
    await openDevToolsPanel(page);
    await emitAllLevels(page);
    await waitForLogCount(page, 7);
    await page.evaluate(axe.source);
    const panel = page.getByTestId("logtape-devtools-panel");

    expect(await panelFailures(panel)).toStrictEqual([]);

    await clickInDevTools(page, "[data-testid='log-row']");
    await expect(panel.getByTestId("log-detail")).toBeAttached();
    expect(await panelFailures(panel)).toStrictEqual([]);

    await clickInDevTools(page, "[data-testid='level-toggle-error']");
    await waitForLogCount(page, 1);
    expect(await panelFailures(panel)).toStrictEqual([]);

    await fillInDevTools(page, "[data-testid='search-input']", "no-log-says-this");
    await expect(panel.getByTestId("log-list-empty")).toHaveText("No logs match the filters");
    expect(await panelFailures(panel)).toStrictEqual([]);

    await clickInDevTools(page, "[data-testid='logtape-devtools-panel'] [aria-expanded='true']");
    await expect(panel.getByTitle("Expand sidebar")).toBeAttached();
    expect(await panelFailures(panel)).toStrictEqual([]);
  });

  test("Tab moves through the panel and past the category field", async ({ page }) => {
    await page.goto("./playground");
    await waitForPlaygroundReady(page);
    await openDevToolsPanel(page);
    await emitAllLevels(page);
    await waitForLogCount(page, 7);
    const panel = page.getByTestId("logtape-devtools-panel");

    await panel.getByTestId("level-toggle-fatal").focus();
    await page.keyboard.press("Tab");
    await expect(panel.getByTestId("category-input")).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(panel.getByTestId("search-input")).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(panel.getByRole("button", { name: "Hide controls" })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(panel.getByTestId("log-row").first()).toBeFocused();
  });
});
