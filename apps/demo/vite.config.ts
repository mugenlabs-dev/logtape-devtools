import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  base: process.env.VITE_BASE_PATH ?? "/",
  define: {
    "import.meta.env.VERCEL_ENV": JSON.stringify(process.env.VERCEL_ENV ?? ""),
  },
  plugins: [
    tailwindcss(),
    tanstackStart({
      // The playground is not here: its panel and loggers exist only in the browser.
      pages: [
        { path: "/", prerender: { enabled: true } },
        { path: "/docs", prerender: { enabled: true } },
        { path: "/developers", prerender: { enabled: true } },
        { path: "/about", prerender: { enabled: true } },
        { path: "/contact", prerender: { enabled: true } },
        { path: "/privacy", prerender: { enabled: true } },
        { path: "/changelog", prerender: { enabled: true } },
        { path: "/changelog/website", prerender: { enabled: true } },
      ],
    }),
    react(),
  ],
  resolve: {
    dedupe: ["react", "react-dom"],
  },
  server: {
    headers: {
      "Referrer-Policy": "strict-origin-when-cross-origin",
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "DENY",
    },
    port: 3001,
    proxy: {
      "/ingest": {
        changeOrigin: true,
        rewrite: (path) =>
          path.startsWith("/ingest/static")
            ? path.replace(/^\/ingest\/static/u, "/static")
            : path.replace(/^\/ingest/u, ""),
        router: (req) =>
          req.url?.includes("/ingest/static")
            ? "https://eu-assets.i.posthog.com"
            : "https://eu.i.posthog.com",
        target: "https://eu.i.posthog.com",
      },
    },
  },
});
