import { createFileRoute } from "@tanstack/react-router";
import { ORG_NAME, PACKAGE_NAME, SITE_URL } from "../content/site";
import { DevelopersPage } from "../pages/developers-page";

export const Route = createFileRoute("/developers")({
  component: DevelopersPage,
  head: () => ({
    links: [{ href: `${SITE_URL}developers`, rel: "canonical" }],
    meta: [
      { title: `Developers · ${PACKAGE_NAME}` },
      {
        content: `Developer portal for ${PACKAGE_NAME} — docs, playground, npm, and agent links from ${ORG_NAME}.`,
        name: "description",
      },
    ],
  }),
});
