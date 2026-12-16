import { createRootRoute, HeadContent, Outlet, Scripts, useLocation } from "@tanstack/react-router";
import { useEffect } from "react";
import {
  GITHUB_ISSUES_URL,
  GITHUB_REPO_URL,
  NPM_URL,
  ORG_NAME,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_URL,
} from "../content/site";
import { Layout } from "../layout";
import { capturePageview } from "../lib/analytics";
import { ErrorPage, NotFoundPage } from "../pages/error-page";
import { ThemeProvider } from "../theme-context";

/** Runs before the first paint, so the page never shows the other theme first. */
const THEME_BOOT_SCRIPT = `(()=>{let s=null;try{s=localStorage.getItem("logtape-devtools:theme")}catch{}let t=window.matchMedia("(prefers-color-scheme: light)").matches?"light":"dark";if(s==="dark"||s==="light")t=s;const r=document.documentElement;r.dataset.theme=t;r.style.colorScheme=t})();`;

// The Organization's contact point is GitHub Issues only: there is no postal address.
const STRUCTURED_DATA = JSON.stringify({
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "SoftwareApplication",
      applicationCategory: "DeveloperApplication",
      author: { "@type": "Organization", name: ORG_NAME },
      description: SITE_DESCRIPTION,
      downloadUrl: NPM_URL,
      name: SITE_NAME,
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      operatingSystem: "Web",
      sameAs: [NPM_URL, GITHUB_REPO_URL],
      url: SITE_URL,
    },
    {
      "@type": "Organization",
      contactPoint: {
        "@type": "ContactPoint",
        contactType: "customer support",
        url: GITHUB_ISSUES_URL,
      },
      name: ORG_NAME,
      sameAs: [GITHUB_REPO_URL],
      url: GITHUB_REPO_URL,
    },
  ],
});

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

const RootComponent = () => (
  // The theme boot script sets data-theme and color-scheme on <html> before hydration.
  <html lang="en" suppressHydrationWarning>
    <head>
      <HeadContent />
      <script
        // biome-ignore lint/security/noDangerouslySetInnerHtml: sets the theme before the first paint
        dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }}
      />
      <script
        // biome-ignore lint/security/noDangerouslySetInnerHtml: JSON-LD structured data
        dangerouslySetInnerHTML={{ __html: STRUCTURED_DATA }}
        type="application/ld+json"
      />
    </head>
    <body>
      <ThemeProvider>
        <Analytics />
        <Layout>
          <Outlet />
        </Layout>
      </ThemeProvider>
      <Scripts />
    </body>
  </html>
);

export const Route = createRootRoute({
  component: RootComponent,
  errorComponent: ErrorPage,
  // A route's own title or description replaces these.
  head: () => ({
    // Each route links its own canonical address.
    links: [{ href: `${import.meta.env.BASE_URL}favicon.png`, rel: "icon", type: "image/png" }],
    meta: [
      { charSet: "utf8" },
      { content: "width=device-width, initial-scale=1.0, viewport-fit=cover", name: "viewport" },
      { title: SITE_NAME },
      { content: SITE_DESCRIPTION, name: "description" },
      { content: "content", name: "is-agentic-site-type" },
      { content: "#0a0a0a", name: "theme-color" },
      // Open Graph
      { content: SITE_NAME, property: "og:title" },
      { content: SITE_DESCRIPTION, property: "og:description" },
      { content: `${SITE_URL}og-image.png`, property: "og:image" },
      { content: SITE_URL, property: "og:url" },
      { content: "website", property: "og:type" },
      // Twitter Card
      { content: "summary_large_image", name: "twitter:card" },
      { content: SITE_NAME, name: "twitter:title" },
      { content: SITE_DESCRIPTION, name: "twitter:description" },
      { content: `${SITE_URL}og-image.png`, name: "twitter:image" },
    ],
  }),
  notFoundComponent: NotFoundPage,
});
