import { expect, test } from "@playwright/test";

/** The highlighter's chunk: its name in the dev server, and in a build. */
const HIGHLIGHTER = /shiki_bundle_web|bundle-web-/u;
/** How long a copy button shows its check mark. */
const COPIED_MS = 2000;

declare global {
  interface Window {
    copiedTimers: number;
    finishCopy?: () => void;
  }
}

test.describe("Docs code blocks", () => {
  test("are highlighted on the next visit after the highlighter failed to load", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    let failed = 0;
    await page.route(HIGHLIGHTER, async (route) => {
      failed += 1;
      await route.abort();
    });
    await page.goto("./docs");
    await expect.poll(() => failed, { timeout: 15_000 }).toBeGreaterThan(0);
    await expect(page.locator(".shiki-wrapper")).toHaveCount(0);
    // The code is there, without colours.
    await expect(page.locator("pre code").first()).toBeAttached();

    await page.unroute(HIGHLIGHTER);
    const header = page.locator("header");
    await header.getByRole("link", { name: "Changelog" }).click();
    await expect(page).toHaveURL(/\/changelog$/u);
    await header.getByRole("link", { name: "Docs" }).click();

    await expect(page.locator(".shiki-wrapper").first()).toBeAttached({ timeout: 15_000 });
    expect(errors).toStrictEqual([]);
  });

  for (const name of ["Copy code", "Copy to clipboard"]) {
    test(`"${name}" starts no timer once its page is gone`, async ({ page }) => {
      await page.addInitScript((copiedMs) => {
        window.copiedTimers = 0;
        const { setTimeout: realSetTimeout } = window;
        window.setTimeout = ((handler: TimerHandler, ms?: number, ...args: unknown[]) => {
          window.copiedTimers += ms === copiedMs ? 1 : 0;
          return realSetTimeout(handler, ms, ...args);
        }) as typeof window.setTimeout;
        // A write that ends when the test says so.
        Object.defineProperty(navigator, "clipboard", {
          value: {
            writeText: () =>
              new Promise<void>((resolve) => {
                window.finishCopy = resolve;
              }),
          },
        });
      }, COPIED_MS);
      await page.goto("./docs");
      const button = page.getByRole("button", { exact: true, name }).first();
      const startCopy = () =>
        expect(async () => {
          await button.click();
          expect(await page.evaluate(() => window.finishCopy !== undefined)).toBe(true);
        }).toPass();
      const finishCopy = () =>
        page.evaluate(async () => {
          const before = window.copiedTimers;
          window.finishCopy?.();
          window.finishCopy = undefined;
          await new Promise(requestAnimationFrame);
          return window.copiedTimers - before;
        });

      // On the page, a finished copy does start one.
      await startCopy();
      expect(await finishCopy()).toBe(1);

      await startCopy();
      await page.locator("header").getByRole("link", { name: "Changelog" }).click();
      await expect(page).toHaveURL(/\/changelog$/u);
      await expect(button).not.toBeAttached();
      expect(await finishCopy()).toBe(0);
    });
  }
});
