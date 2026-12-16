import { createFileRoute } from "@tanstack/react-router";
import { PACKAGE_NAME, SITE_NAME, SITE_URL } from "../content/site";
import { ContactPage } from "../pages/contact-page";

export const Route = createFileRoute("/contact")({
  component: ContactPage,
  head: () => ({
    links: [{ href: `${SITE_URL}contact`, rel: "canonical" }],
    meta: [
      { title: `Contact · ${PACKAGE_NAME}` },
      { content: `Contact ${SITE_NAME} via GitHub Issues.`, name: "description" },
    ],
  }),
});
