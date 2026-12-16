import { createFileRoute } from "@tanstack/react-router";
import { SITE_NAME, SITE_URL } from "../content/site";
import { PlaygroundPage } from "../pages/playground-page";

export const Route = createFileRoute("/playground")({
  component: PlaygroundPage,
  head: () => ({
    links: [{ href: `${SITE_URL}playground`, rel: "canonical" }],
    meta: [{ title: `Playground — ${SITE_NAME}` }, { content: "noindex", name: "robots" }],
  }),
  // The panel and the loggers exist only in the browser.
  ssr: false,
});
