import { createFileRoute } from "@tanstack/react-router";
import { WebsiteChangelog } from "../../changelog/website-changelog";
import { PACKAGE_NAME, SITE_NAME, SITE_URL } from "../../content/site";

export const Route = createFileRoute("/changelog/website")({
  component: WebsiteChangelog,
  head: () => ({
    links: [{ href: `${SITE_URL}changelog/website`, rel: "canonical" }],
    meta: [
      { title: `Website changelog · ${PACKAGE_NAME}` },
      {
        content: `Changes to the ${SITE_NAME} website, and the day each one reached production.`,
        name: "description",
      },
    ],
  }),
});
