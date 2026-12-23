import type { Page } from "@playwright/test";
import { expect, test } from "@playwright/test";

const FIRST_CAPTION = "A healthy app is noisy — every severity mixed together.";
/** The demos' observer is the only one with this threshold (feature-demos.tsx). */
const DEMO_THRESHOLD = 0.3;

declare global {
  interface Window {
    demosWatched: number;
  }
}

/** Reports each demo once, with these entries in one callback. */
const reportDemosAs = (page: Page, entries: boolean[]) =>
  page.addInitScript(
    ({ states, threshold }) => {
      window.demosWatched = 0;
      const Real = window.IntersectionObserver;
      window.IntersectionObserver = class extends Real {
        readonly #report: ((target: Element) => void) | null = null;
        constructor(callback: IntersectionObserverCallback, options?: IntersectionObserverInit) {
          super(callback, options);
          if (options?.threshold === threshold) {
            this.#report = (target) =>
              callback(states.map((isIntersecting) => ({ isIntersecting, target })) as never, this);
          }
        }
        observe(target: Element) {
          if (this.#report) {
            window.demosWatched += 1;
            setTimeout(this.#report, 0, target);
          } else {
            super.observe(target);
          }
        }
      };
    },
    { states: entries, threshold: DEMO_THRESHOLD }
  );

/** The page is prerendered; the demos start once React hydrates. */
const waitForDemos = (page: Page) =>
  expect
    .poll(() => page.evaluate(() => window.demosWatched), { timeout: 15_000 })
    .toBeGreaterThan(0);

test.describe("Feature demos", () => {
  test("play while they are on screen", async ({ page }) => {
    await reportDemosAs(page, [false, true]);
    await page.goto("./docs");
    await waitForDemos(page);

    await expect(page.getByText(FIRST_CAPTION)).not.toBeAttached({ timeout: 6000 });
  });

  test("stay still when they came and went before the browser reported it", async ({ page }) => {
    await reportDemosAs(page, [true, false]);
    await page.goto("./docs");
    await waitForDemos(page);

    // Longer than a step of the demo (2.1 s).
    await page.waitForTimeout(3000);
    await expect(page.getByText(FIRST_CAPTION)).toBeAttached();
  });
});
