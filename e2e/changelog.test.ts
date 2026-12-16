import { expect, test } from "@playwright/test";

test.describe("Changelog", () => {
  test("header link opens the package changelog, newest release first", async ({ page }) => {
    await page.goto("./");
    await page.getByRole("banner").getByRole("link", { exact: true, name: "Changelog" }).click();

    await expect(page).toHaveURL(/\/changelog\/?$/u);
    await expect(page.getByRole("heading", { level: 1, name: "Changelog" })).toBeVisible();

    const releases = page.locator("article[id^='v']");
    await expect(releases.first().getByText("latest", { exact: true })).toBeVisible();
    // Only the newest release carries the badge.
    await expect(page.getByText("latest", { exact: true })).toHaveCount(1);
    await expect(releases.last()).toHaveAttribute("id", "v0.2.0");

    const dates = await releases
      .locator("time")
      .evaluateAll((times) => times.map((time) => time.getAttribute("datetime") ?? ""));
    expect(dates.length).toBeGreaterThanOrEqual(10);
    expect(dates).toEqual([...dates].sort().reverse());
  });

  test("a long release starts collapsed and expands", async ({ page }) => {
    await page.goto("./changelog");
    const release = page.locator("article[id='v0.4.0']");
    const items = release.getByRole("listitem");
    const toggle = release.getByRole("button", { name: /^Show \d+ more changes$/u });

    await expect(items).toHaveCount(5);
    // The page is prerendered; the button does nothing until React hydrates.
    await expect(async () => {
      await toggle.click({ timeout: 500 });
      await expect(release.getByRole("button", { name: "Show fewer" })).toBeVisible({
        timeout: 500,
      });
    }).toPass();
    expect(await items.count()).toBeGreaterThan(5);

    await release.getByRole("button", { name: "Show fewer" }).click();
    await expect(items).toHaveCount(5);
  });

  test("the Website tab has its own URL and its own entries", async ({ page }) => {
    await page.goto("./changelog");
    const tabs = page.getByRole("navigation", { name: "Changelogs" });
    await expect(tabs.getByRole("link", { name: /^Package/u })).toHaveAttribute(
      "aria-current",
      "page"
    );

    await tabs.getByRole("link", { name: /^Website/u }).click();

    await expect(page).toHaveURL(/\/changelog\/website\/?$/u);
    await expect(tabs.getByRole("link", { name: /^Website/u })).toHaveAttribute(
      "aria-current",
      "page"
    );
    await expect(page.locator("article[id^='v']")).toHaveCount(0);
    await expect(page.getByRole("heading", { level: 2 }).first()).toBeVisible();
    // The header link stays active on the sub-page.
    await expect(
      page.getByRole("banner").getByRole("link", { exact: true, name: "Changelog" })
    ).toHaveAttribute("aria-current", "page");
  });

  test("loads directly at /changelog/website", async ({ page }) => {
    const response = await page.goto("./changelog/website");
    expect(response?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1, name: "Changelog" })).toBeVisible();
  });
});
