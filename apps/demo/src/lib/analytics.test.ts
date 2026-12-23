// @vitest-environment-options { "url": "https://logtape-devtools.mugenlabs.dev/" }
import type { CaptureResult, PostHogConfig } from "posthog-js";
import { posthog } from "posthog-js";
import { afterEach, describe, expect, it, vi } from "vitest";
import { capturePageview, initPostHog } from "./analytics";

describe("capturePageview", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("reports the page it was called on, also when PostHog loads later", async () => {
    vi.stubEnv("VITE_PUBLIC_POSTHOG_KEY", "phc_test");
    vi.stubEnv("VERCEL_ENV", "production");
    const events: CaptureResult[] = [];
    // The real client with the site's own options. `before_send` returning null
    // drops every event, so nothing leaves the test.
    const init = posthog.init.bind(posthog);
    vi.spyOn(posthog, "init").mockImplementation((key, config) =>
      init(key, {
        ...(config as Partial<PostHogConfig>),
        before_send: (event) => {
          if (event) {
            events.push(event);
          }
          return null;
        },
        capture_exceptions: false,
        disable_external_dependency_loading: true,
        opt_out_useragent_filter: true,
      })
    );

    initPostHog();
    capturePageview();
    window.history.pushState(null, "", "/playground?level=info");
    capturePageview();

    await vi.waitFor(() => expect(events).toHaveLength(2));
    expect(
      events.map(({ event, properties }) => [event, properties.$current_url, properties.$pathname])
    ).toStrictEqual([
      ["$pageview", "https://logtape-devtools.mugenlabs.dev/", "/"],
      ["$pageview", "https://logtape-devtools.mugenlabs.dev/playground?level=info", "/playground"],
    ]);
  });
});
