import { createFileRoute } from "@tanstack/react-router";
import { PACKAGE_NAME, SITE_NAME, SITE_URL } from "../content/site";
import { PrivacyPage } from "../pages/privacy-page";

export const Route = createFileRoute("/privacy")({
  component: PrivacyPage,
  head: () => ({
    links: [{ href: `${SITE_URL}privacy`, rel: "canonical" }],
    meta: [
      { title: `Privacy · ${PACKAGE_NAME}` },
      {
        content: `Privacy for ${SITE_NAME} — PostHog (EU) for page visits and errors; cookieless; npm library sends nothing to Mugenlabs.`,
        name: "description",
      },
    ],
  }),
});
