import { createFileRoute } from "@tanstack/react-router";
import { ORG_NAME, PACKAGE_NAME, SITE_URL } from "../content/site";
import { AboutPage } from "../pages/about-page";

export const Route = createFileRoute("/about")({
  component: AboutPage,
  head: () => ({
    links: [{ href: `${SITE_URL}about`, rel: "canonical" }],
    meta: [
      { title: `About · ${PACKAGE_NAME}` },
      {
        content: `About ${PACKAGE_NAME} — the ${ORG_NAME} TanStack DevTools plugin for LogTape.`,
        name: "description",
      },
    ],
  }),
});
