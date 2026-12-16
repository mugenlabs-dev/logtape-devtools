import { createFileRoute } from "@tanstack/react-router";
import { SITE_NAME, SITE_URL } from "../content/site";
import { DocsPage } from "../pages/docs-page";

export const Route = createFileRoute("/")({
  component: DocsPage,
  head: () => ({
    links: [{ href: SITE_URL, rel: "canonical" }],
    meta: [{ title: `${SITE_NAME} — A TanStack DevTools plugin for LogTape` }],
  }),
});
