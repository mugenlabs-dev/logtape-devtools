import { expect, test } from "@playwright/test";

test.describe("Docs section list", () => {
  test("a link scrolls to its section and is marked as the current one", async ({ page }) => {
    await page.setViewportSize({ height: 800, width: 1280 });
    await page.goto("./docs");
    const nav = page.getByRole("navigation", { name: "On this page" });

    // The page is prerendered; a click marks its link once React hydrates.
    await expect(async () => {
      await nav.getByRole("link", { name: "Production" }).click();
      await expect(nav.locator("[aria-current]")).toHaveText("Production", { timeout: 500 });
    }).toPass();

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

  test("the mark stays on the second of two quick picks", async ({ page }) => {
    await page.setViewportSize({ height: 800, width: 1280 });
    await page.goto("./docs");
    const nav = page.getByRole("navigation", { name: "On this page" });
    await expect(async () => {
      await nav.getByRole("link", { name: "Installation" }).click();
      await expect(nav.locator("[aria-current]")).toHaveText("Installation", { timeout: 500 });
    }).toPass();
    // Let that pick's own 800 ms pass.
    await page.waitForTimeout(1000);

    const marks = await nav.evaluate(async (list) => {
      const link = (id: string) => list.querySelector<HTMLElement>(`a[href="#${id}"]`);
      const sleep = (ms: number) =>
        new Promise((resolve) => {
          setTimeout(resolve, ms);
        });
      link("quick-start")?.click();
      await sleep(700);
      link("troubleshooting")?.click();
      await sleep(50);
      const seen = new Set<string>();
      const start = performance.now();
      while (performance.now() - start < 1500) {
        seen.add(list.querySelector("[aria-current]")?.textContent ?? "");
        await new Promise(requestAnimationFrame);
      }
      return [...seen];
    });

    expect(marks).toStrictEqual(["Troubleshooting"]);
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
