import { expect, test } from "@playwright/test";

test.describe("Site theme", () => {
  test("two quick clicks on the toggle end on the theme they started from", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto("./about");
    const root = page.locator("html");
    const toggle = page.getByRole("button", { name: /^Switch to (?:dark|light) mode$/u });

    // The page is prerendered; the toggle works once React hydrates.
    const first = await root.getAttribute("data-theme");
    await expect(async () => {
      await toggle.click();
      await expect(root).not.toHaveAttribute("data-theme", String(first), { timeout: 500 });
    }).toPass();
    const start = String(await root.getAttribute("data-theme"));
    // The transition's animation covers the page while it runs.
    await page.waitForTimeout(700);

    await toggle.evaluate((button) => {
      (button as HTMLButtonElement).click();
      (button as HTMLButtonElement).click();
    });
    await page.waitForTimeout(1000);

    await expect(root).toHaveAttribute("data-theme", start);
    expect(errors).toStrictEqual([]);
  });
});
