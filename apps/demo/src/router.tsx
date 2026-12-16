import {
  createRootRoute,
  createRoute,
  HeadContent,
  Outlet,
  useLocation,
} from "@tanstack/react-router";
import { useEffect } from "react";
import { PackageChangelog } from "./changelog/package-changelog";
import { WebsiteChangelog } from "./changelog/website-changelog";
import { ORG_NAME, PACKAGE_NAME, SITE_DESCRIPTION, SITE_NAME } from "./content/site";
import { Layout } from "./layout";
import { capturePageview } from "./lib/analytics";
import { AboutPage } from "./pages/about-page";
import { ContactPage } from "./pages/contact-page";
import { DevelopersPage } from "./pages/developers-page";
import { DocsPage } from "./pages/docs-page";
import { ErrorPage, NotFoundPage } from "./pages/error-page";
import { PlaygroundPage } from "./pages/playground-page";
import { PrivacyPage } from "./pages/privacy-page";

const Analytics = () => {
  // Hash changes (in-page anchors) are not new pages.
  const page = useLocation({ select: (location) => location.pathname + location.searchStr });

  useEffect(() => {
    if (!page) {
      return;
    }
    capturePageview();
  }, [page]);

  return null;
};

const rootRoute = createRootRoute({
  component: () => (
    <>
      <HeadContent />
      <Analytics />
      <Layout>
        <Outlet />
      </Layout>
    </>
  ),
  errorComponent: ErrorPage,
  // A route's own title or description replaces these.
  head: () => ({
    meta: [{ title: SITE_NAME }, { content: SITE_DESCRIPTION, name: "description" }],
  }),
  notFoundComponent: NotFoundPage,
});

const indexRoute = createRoute({
  component: DocsPage,
  getParentRoute: () => rootRoute,
  head: () => ({
    meta: [{ title: `${SITE_NAME} — A TanStack DevTools plugin for LogTape` }],
  }),
  path: "/",
});

const docsRoute = createRoute({
  component: DocsPage,
  getParentRoute: () => rootRoute,
  head: () => ({
    meta: [
      { title: `Docs · ${PACKAGE_NAME}` },
      {
        content: `${SITE_DESCRIPTION} Documentation and API reference for ${PACKAGE_NAME}.`,
        name: "description",
      },
    ],
  }),
  path: "/docs",
});

const playgroundRoute = createRoute({
  component: PlaygroundPage,
  getParentRoute: () => rootRoute,
  head: () => ({
    meta: [{ title: `Playground — ${SITE_NAME}` }, { content: "noindex", name: "robots" }],
  }),
  path: "/playground",
});

const developersRoute = createRoute({
  component: DevelopersPage,
  getParentRoute: () => rootRoute,
  head: () => ({
    meta: [
      { title: `Developers · ${PACKAGE_NAME}` },
      {
        content: `Developer portal for ${PACKAGE_NAME} — docs, playground, npm, and agent links from ${ORG_NAME}.`,
        name: "description",
      },
    ],
  }),
  path: "/developers",
});

const aboutRoute = createRoute({
  component: AboutPage,
  getParentRoute: () => rootRoute,
  head: () => ({
    meta: [
      { title: `About · ${PACKAGE_NAME}` },
      {
        content: `About ${PACKAGE_NAME} — the ${ORG_NAME} TanStack DevTools plugin for LogTape.`,
        name: "description",
      },
    ],
  }),
  path: "/about",
});

const contactRoute = createRoute({
  component: ContactPage,
  getParentRoute: () => rootRoute,
  head: () => ({
    meta: [
      { title: `Contact · ${PACKAGE_NAME}` },
      {
        content: `Contact ${SITE_NAME} via GitHub Issues.`,
        name: "description",
      },
    ],
  }),
  path: "/contact",
});

const privacyRoute = createRoute({
  component: PrivacyPage,
  getParentRoute: () => rootRoute,
  head: () => ({
    meta: [
      { title: `Privacy · ${PACKAGE_NAME}` },
      {
        content: `Privacy for ${SITE_NAME} — PostHog (EU) for page visits and errors; cookieless; npm library sends nothing to Mugenlabs.`,
        name: "description",
      },
    ],
  }),
  path: "/privacy",
});

const changelogRoute = createRoute({
  component: PackageChangelog,
  getParentRoute: () => rootRoute,
  head: () => ({
    meta: [
      { title: `Changelog · ${PACKAGE_NAME}` },
      {
        content: `Every release of ${PACKAGE_NAME}: what was added, changed, fixed or broken, and the date it reached npm.`,
        name: "description",
      },
    ],
  }),
  path: "/changelog",
});

const changelogWebsiteRoute = createRoute({
  component: WebsiteChangelog,
  getParentRoute: () => rootRoute,
  head: () => ({
    meta: [
      { title: `Website changelog · ${PACKAGE_NAME}` },
      {
        content: `Changes to the ${SITE_NAME} website, and the day each one reached production.`,
        name: "description",
      },
    ],
  }),
  path: "/changelog/website",
});

export const routeTree = rootRoute.addChildren([
  indexRoute,
  docsRoute,
  playgroundRoute,
  changelogRoute,
  changelogWebsiteRoute,
  developersRoute,
  aboutRoute,
  contactRoute,
  privacyRoute,
]);
