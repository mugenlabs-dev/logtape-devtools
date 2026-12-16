import { createRouter, RouterProvider } from "@tanstack/react-router";
import { createRoot } from "react-dom/client";

import { initPostHog } from "./lib/analytics";
import { routeTree } from "./router";
import "./styles.css";
import { ThemeProvider } from "./theme-context";

initPostHog();

// index.html carries a description for readers that run no JavaScript. The
// router writes each route's own, so the static one would be a second tag.
document.querySelector('meta[name="description"]')?.remove();

const router = createRouter({ routeTree });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

// biome-ignore lint/style/noNonNullAssertion: root element always exists
createRoot(document.getElementById("root")!).render(
  <ThemeProvider>
    <RouterProvider router={router} />
  </ThemeProvider>
);
