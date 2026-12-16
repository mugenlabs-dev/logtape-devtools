import { createFileRoute } from "@tanstack/react-router";
import { PACKAGE_NAME, SITE_DESCRIPTION, SITE_URL } from "../content/site";
import { DocsPage } from "../pages/docs-page";

export const Route = createFileRoute("/docs")({
  component: DocsPage,
  head: () => ({
    links: [{ href: `${SITE_URL}docs`, rel: "canonical" }],
    meta: [
      { title: `Docs · ${PACKAGE_NAME}` },
      {
        content: `${SITE_DESCRIPTION} Documentation and API reference for ${PACKAGE_NAME}.`,
        name: "description",
      },
    ],
  }),
});
