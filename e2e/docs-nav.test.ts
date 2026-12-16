import { expect, test } from "@playwright/test";

test.describe("Docs section list", () => {
  test("a link scrolls to its section and is marked as the current one", async ({ page }) => {
    await page.setViewportSize({ height: 800, width: 1280 });
    await page.goto("./docs");
    const nav = page.getByRole("navigation", { name: "On this page" });

    await nav.getByRole("link", { name: "Production" }).click();

    await expect(page).toHaveURL(/#production$/u);
    await expect(page.getByRole("heading", { name: "Production" })).toBeInViewport();
    await expect(nav.locator("[aria-current]")).toHaveText("Production");
  });

  test("the mark follows the section being read", async ({ page }) => {
    await page.setViewportSize({ height: 800, width: 1280 });
    await page.goto("./docs");
    const nav = page.getByRole("navigation", { name: "On this page" });

    // The page is prerendered; the list follows the scroll once React hydrates.
    await expect(async () => {
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.getByRole("heading", { name: "API Reference" }).scrollIntoViewIfNeeded();
      await page.mouse.wheel(0, 400);
      await expect(nav.locator("[aria-current]")).toHaveText("API Reference", { timeout: 500 });
    }).toPass();
  });

  test("the list is left out where it does not fit", async ({ page }) => {
    await page.setViewportSize({ height: 800, width: 1000 });
    await page.goto("./docs");

    await expect(page.getByRole("navigation", { name: "On this page" })).toBeHidden();
    await expect(page.getByRole("heading", { name: "Quick Start" })).toBeVisible();
  });

  test("a troubleshooting question opens to its answers", async ({ page }) => {
    await page.goto("./docs");
    const question = page.locator("details", { hasText: "No logs appear in the panel" });

    await expect(question.getByText("Check for a store mismatch")).toBeHidden();
    await question.locator("summary").click();

    await expect(question.getByText("Check for a store mismatch")).toBeVisible();
  });
});
