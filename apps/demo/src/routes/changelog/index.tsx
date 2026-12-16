import { createFileRoute } from "@tanstack/react-router";
import { PackageChangelog } from "../../changelog/package-changelog";
import { PACKAGE_NAME, SITE_URL } from "../../content/site";

export const Route = createFileRoute("/changelog/")({
  component: PackageChangelog,
  head: () => ({
    links: [{ href: `${SITE_URL}changelog`, rel: "canonical" }],
    meta: [
      { title: `Changelog · ${PACKAGE_NAME}` },
      {
        content: `Every release of ${PACKAGE_NAME}: what was added, changed, fixed or broken, and the date it reached npm.`,
        name: "description",
      },
    ],
  }),
});
