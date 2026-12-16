import { expect, test } from "@playwright/test";

// vercel.json and api/error.ts only take effect on a deployment. The run on main
// tests the preview with these before it is promoted; the dev server has neither.
const deployed = process.env.BASE_URL?.startsWith("https://") === true;

test.describe("Deployed routes", () => {
  test.skip(!deployed, "Needs a deployment: set BASE_URL to its https address");

  test("/docs answers a Markdown request with the full documentation", async ({ request }) => {
    const response = await request.get("./docs", { headers: { accept: "text/markdown" } });

    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain("text/markdown");
    expect(response.headers().vary?.toLowerCase()).toContain("accept");
    expect(await response.text()).toContain("# @mugenlabs/logtape-devtools");
  });

  test("/docs answers a browser with the page", async ({ request }) => {
    const response = await request.get("./docs", { headers: { accept: "text/html" } });

    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain("text/html");
    expect(response.headers().vary?.toLowerCase()).toContain("accept");
  });

  test("/llms-full.txt is served", async ({ request }) => {
    const response = await request.get("./llms-full.txt");

    expect(response.status()).toBe(200);
    expect(await response.text()).toContain("## Quick Start");
  });

  test("an unknown address answers a Markdown request with a 404 kept out of indexes", async ({
    request,
  }) => {
    const response = await request.get("./no-such-page", { headers: { accept: "text/markdown" } });

    expect(response.status()).toBe(404);
    expect(response.headers()["content-type"]).toContain("text/markdown");
    expect(response.headers()["x-robots-tag"]).toBe("noindex");
  });

  test("GET /api/v1/site returns the catalog", async ({ request }) => {
    const response = await request.get("./api/v1/site");

    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain("application/json");
    expect((await response.json()).links.docsMarkdown).toContain("/llms-full.txt");
  });

  test("POST /api/v1/site is refused with a 405 problem", async ({ request }) => {
    const response = await request.post("./api/v1/site", { data: {} });

    expect(response.status()).toBe(405);
    expect(response.headers()["content-type"]).toContain("application/problem+json");
    expect(response.headers().allow).toBe("GET, HEAD, OPTIONS");
    expect(await response.json()).toMatchObject({ code: "method_not_allowed", status: 405 });
  });

  test("an unknown API path is a 404 problem", async ({ request }) => {
    const response = await request.get("./api/v1/no-such-thing");

    expect(response.status()).toBe(404);
    expect(response.headers()["content-type"]).toContain("application/problem+json");
    expect(await response.json()).toMatchObject({ code: "not_found", status: 404 });
  });

  test("OPTIONS /api/v1/site answers 204 with the allowed methods", async ({ request }) => {
    const response = await request.fetch("./api/v1/site", { method: "OPTIONS" });

    expect(response.status()).toBe(204);
    expect(response.headers().allow).toBe("GET, HEAD, OPTIONS");
  });
});
