import { expect, test } from "@playwright/test";

const PAGES = [
  ["./", /A TanStack DevTools plugin for LogTape$/u],
  ["./docs", /^Docs · /u],
  ["./playground", /^Playground — /u],
  ["./changelog", /^Changelog · /u],
  ["./changelog/website", /^Website changelog · /u],
  ["./developers", /^Developers · /u],
  ["./about", /^About · /u],
  ["./contact", /^Contact · /u],
  ["./privacy", /^Privacy · /u],
] as const;

test.describe("Page head", () => {
  for (const [path, title] of PAGES) {
    test(`${path} has its own title and one description`, async ({ page }) => {
      await page.goto(path);
      await expect(page).toHaveTitle(title);
      await expect(page.locator('meta[name="description"]')).toHaveCount(1);
    });
  }
});
