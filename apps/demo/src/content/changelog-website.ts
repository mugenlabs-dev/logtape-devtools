import type { SiteChange } from "../changelog/types";

/**
 * Changes to this website, newest first. Add an entry when a change a visitor
 * can notice reaches production. Plain text, with `backticks` for code.
 */
export const SITE_CHANGES: SiteChange[] = [
  {
    date: "2026-12-23",
    items: [
      {
        tag: "Playground",
        text: "Logs keep reaching the panel when you leave the playground and come back. After the first visit it recorded none until a reload.",
      },
      {
        tag: "Playground",
        text: "In a narrow panel, going back from a log puts the focus on its row, and a new log no longer takes it from the search field.",
      },
      {
        tag: "Docs",
        text: "The section list keeps its mark on the section you picked when you pick two in quick succession, and code blocks get their colours on your next visit to the page if the highlighter failed to load.",
      },
      {
        tag: "Fix",
        text: "Two quick clicks on the theme button bring back the theme you started with.",
      },
    ],
    prs: [63],
    title: "A playground that keeps logging, and steadier focus",
  },
  {
    date: "2026-12-21",
    items: [
      {
        tag: "Playground",
        text: "A log you open stays open until you close it or press Clear. It closed by itself when a filter hid its row, or when newer logs pushed it out.",
      },
      {
        tag: "Docs",
        text: "The API reference lists the fields of `DevtoolsLogRecord`, `LogLevel`, `DevtoolsSink` and the store's `getMaxRecords`, and the quick start says the panel follows the theme of TanStack DevTools.",
      },
    ],
    prs: [60],
    title: "An open log stays open, and a fuller API reference",
  },
  {
    date: "2026-12-17",
    items: [
      {
        tag: "Design",
        text: "The feature illustrations on the home page are redrawn in the panel's new look: rows that start with their level, levels with a count of their logs, and a log that opens beside the list.",
      },
      {
        tag: "Docs",
        text: "The package changelog lists 0.5.0.",
      },
    ],
    prs: [59],
    title: "Illustrations in the panel's new look",
  },
  {
    date: "2026-12-17",
    items: [
      {
        tag: "Playground",
        text: "The panel has a new look, after TanStack Query's devtools: the levels are in a row on top, each with a count of its logs, and a log you click opens beside the list.",
      },
      {
        tag: "Playground",
        text: "The panel is light or dark with TanStack DevTools, and changes when you pick a theme in their settings.",
      },
      {
        tag: "Docs",
        text: "The feature list and the screenshot in the documentation show the new panel.",
      },
    ],
    prs: [57],
    title: "A new look for the panel",
  },
  {
    date: "2026-12-16",
    items: [
      {
        tag: "Playground",
        text: "The panel's sidebar fits the DevTools shell at its default height: the level toggles are in one row, and Search is above Category, so the categories you pick are listed at the bottom.",
      },
    ],
    prs: [50],
    title: "A sidebar that fits the panel",
  },
  {
    date: "2026-12-16",
    items: [
      {
        tag: "Playground",
        text: "The playground runs the panel inside TanStack DevTools 0.10, the current version, with its new header and plugin tabs.",
      },
      {
        tag: "Docs",
        text: "The compatibility notes list `@tanstack/react-devtools` 0.10 next to 0.9.",
      },
    ],
    prs: [48],
    title: "TanStack DevTools 0.10 in the playground",
  },
  {
    date: "2026-12-16",
    items: [
      {
        tag: "Playground",
        text: "The category filter of the panel in the playground is a button that opens a list with its own search field. While the list is open, the rest of the page stays available to a screen reader.",
      },
      {
        tag: "Playground",
        text: "In a narrow panel a row keeps its category and its message, and the keyboard focus stays in the list while new logs arrive.",
      },
      {
        tag: "Docs",
        text: "The Developers page links the changelog and `/llms-full.txt`.",
      },
    ],
    prs: [37, 45],
    title: "Category list in the playground",
  },
  {
    date: "2026-12-16",
    items: [
      {
        tag: "Performance",
        text: "Every page but the playground is built to HTML ahead of time, so its content shows before the JavaScript loads, and without it.",
      },
      {
        tag: "Infrastructure",
        text: "Each page lists the inline scripts it may run, by hash, in its own Content-Security-Policy. Any other inline script is blocked.",
      },
    ],
    prs: [42],
    title: "Prerendered pages",
  },
  {
    date: "2026-12-16",
    items: [
      {
        tag: "Docs",
        text: "The docs have a list of their sections beside the content on wide screens, marking the one you are reading, and a new Troubleshooting section.",
      },
      {
        tag: "Docs",
        text: "The full documentation is available as Markdown at `/llms-full.txt`, and `/docs` returns it to a request that asks for `text/markdown`.",
      },
      {
        tag: "Infrastructure",
        text: "`/api/v1/site` answers a method it does not support with 405 and `OPTIONS` with 204, and unknown `/api` paths with a 404, all as `application/problem+json`.",
      },
      {
        tag: "Fix",
        text: "The Start Auto-Log button keeps its contrast in the light theme while the pointer is on it.",
      },
    ],
    prs: [36],
    title: "Docs sidebar and Markdown docs",
  },
  {
    date: "2026-12-16",
    items: [
      {
        tag: "Docs",
        text: "This changelog: one log for the package and one for the website, each entry with the date it shipped.",
      },
      {
        tag: "Design",
        text: "The header's GitHub link is an icon button, next to the theme toggle.",
      },
      {
        tag: "Playground",
        text: "The panel in the playground can be used from the keyboard: Tab moves past the category field, the fields show a focus ring, and the small controls are easier to hit. Times show milliseconds.",
      },
      {
        tag: "Fix",
        text: "The Docs, Developers, About, Contact and Privacy pages have their own title in the browser tab, and each page has one description.",
      },
      {
        tag: "Fix",
        text: "Text on every page meets WCAG AA contrast in both themes: links and tabs in the light theme, the level buttons in the playground, code comments, and the small demos on the home page.",
      },
    ],
    prs: [32],
    title: "Changelog",
  },
  {
    date: "2026-10-20",
    items: [
      {
        tag: "Infrastructure",
        text: "The site sends a Content-Security-Policy, and files under `/assets/` are cached for a year.",
      },
      {
        tag: "Fix",
        text: "Dimmed text meets WCAG AA contrast, and the hidden floating buttons are out of the Tab order.",
      },
    ],
    prs: [],
    title: "Content Security Policy and contrast",
  },
  {
    date: "2026-10-19",
    items: [
      {
        tag: "Infrastructure",
        text: "Analytics load only on the production site and never in automated browsers. Autocapture, session recording and feature flags are off, and Do Not Track is respected.",
      },
      {
        tag: "Infrastructure",
        text: "Every route sends `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy` and `Permissions-Policy`.",
      },
      {
        tag: "Docs",
        text: "The Privacy page says what the analytics collect.",
      },
    ],
    prs: [],
    title: "Quieter analytics and security headers",
  },
  {
    date: "2026-10-09",
    items: [
      {
        tag: "Infrastructure",
        text: "Cookieless PostHog (EU) counts page visits and reports errors on this site. The npm package sends nothing.",
      },
    ],
    prs: [12],
    title: "Analytics and error tracking",
  },
  {
    date: "2026-10-08",
    items: [
      {
        tag: "Docs",
        text: "New Developers, About, Contact and Privacy pages, a footer that links them, and the docs at `/docs` as well as the home page.",
      },
      {
        tag: "Infrastructure",
        text: "For agents: `llms.txt`, a Markdown home page for `Accept: text/markdown`, a site catalog at `/api/v1/site` with an OpenAPI description, a sitemap, and 404s as HTML, Markdown or JSON.",
      },
      {
        tag: "Design",
        text: "One set of colour tokens for both themes, fluid type, one focus ring, press feedback on controls and 44px touch targets in the header.",
      },
    ],
    prs: [9, 10, 11],
    title: "Pages for agents and a CSS foundation",
  },
  {
    date: "2026-09-03",
    items: [
      {
        tag: "Docs",
        text: "A not-found page, a title for each route and a Skip to content link.",
      },
      {
        tag: "Performance",
        text: "The code highlighter loads when the first code block needs it.",
      },
      {
        tag: "Fix",
        text: "Headings follow their order, and the feature demos stay still under `prefers-reduced-motion`.",
      },
    ],
    prs: [],
    title: "Not-found page and route titles",
  },
  {
    date: "2026-08-21",
    items: [
      {
        tag: "Docs",
        text: "Each feature on the home page has a small animated demo of the panel doing it.",
      },
    ],
    prs: [],
    title: "Animated feature demos",
  },
  {
    date: "2026-07-25",
    items: [
      {
        tag: "Docs",
        text: "The docs cover 0.3.0: `createLogTapeDevtools()`, the `/sink` entry point and the renamed options.",
      },
      {
        tag: "Playground",
        text: "The playground is set up with `createLogTapeDevtools()`.",
      },
    ],
    prs: [],
    title: "Docs for 0.3.0",
  },
  {
    date: "2026-04-13",
    items: [
      {
        tag: "Docs",
        text: "The site goes live with the docs and a playground that runs the panel.",
      },
    ],
    prs: [],
    title: "Launch",
  },
];
