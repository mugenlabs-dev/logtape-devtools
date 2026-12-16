import type { PackageRelease } from "../changelog/types";

const release = (version: string) =>
  `https://github.com/mugenlabs-dev/logtape-devtools/releases/tag/%40mugenlabs/logtape-devtools%40${version}`;

/**
 * Releases of `@mugenlabs/logtape-devtools`, newest first. Add an entry when a
 * version is published: the text comes from packages/core/CHANGELOG.md, written
 * for someone upgrading, and the date is the npm publish date.
 * Plain text, with `backticks` for code.
 */
export const PACKAGE_RELEASES: PackageRelease[] = [
  {
    added: [],
    breaking: [],
    bump: "patch",
    changed: [
      'The category filter is a button that opens a list with its own search field. The button says "All categories" or how many are chosen, and the chosen ones sit under it as chips.',
    ],
    date: "2026-12-16",
    fixed: [
      "While the category list is open, the rest of the page is no longer hidden from screen readers.",
      "In the category list, the option the arrow keys or the pointer are on has a background. It had none, so the keyboard gave no sign of which option Enter would pick.",
      "The placeholder of the search fields has 4.5:1 against the panel. The browser's own grey was under it.",
    ],
    headline:
      "The category filter opens from a button, and its list no longer hides the page from screen readers.",
    prs: [45],
    url: release("0.4.9"),
    version: "0.4.9",
  },
  {
    added: [
      "The README has an Upgrading section, listing the changes since 0.3 that can need action when you update.",
      "An open row names its detail with `aria-controls`.",
    ],
    breaking: [],
    bump: "patch",
    changed: ["Built with tsup 9 and TypeScript 6. The API and the panel are unchanged."],
    date: "2026-12-16",
    fixed: [
      "`createLogStore({ maxRecords: Infinity })` and `setMaxSize(Infinity)` keep every record. They used to keep none, because a limit that was not finite was read as `0`.",
      "In a narrow panel a row keeps its category and its message. The caller is left out of a list under 420px wide, and the time under 340px. Both are still in the open row's detail. The message used to be squeezed to nothing and the row ran past the edge of the list.",
      "While the keyboard focus is on a row, the list stays where it is and catches up when the focus leaves it. Following new logs used to scroll the focused row out of the list, which dropped the focus to the page.",
      "When the focused row goes away, because its record was evicted or filtered out, the focus moves to a row that is still there.",
    ],
    headline:
      "A limit of Infinity keeps every record, and rows stay readable and keep the keyboard focus in a narrow panel.",
    prs: [36, 37, 39, 40],
    url: release("0.4.8"),
    version: "0.4.8",
  },
  {
    added: [
      "Changing a filter or the search tells a screen reader how many logs are left. The level toggles are a named group.",
      "A record's data can be scrolled from the keyboard when it is taller than its box.",
    ],
    breaking: [],
    bump: "patch",
    changed: [
      "Times show milliseconds (`12:04:01.250`), and a record's detail shows the date too.",
      "The level toggles use the same three letters as the badges in the rows (`TRC`, `DBG`, `WRN`, `FTL`).",
      "A log from the root logger, which has no category, shows as `(root)` in its row, its detail and the category filter, where it was blank.",
      'The list says "No logs match the filters" when the filters hide every log, where it said "No logs yet".',
      "Level toggles, the clear links, the chip remove buttons and the compact Pause and Clear buttons are at least 24px in each direction.",
      "Transitions are off under `prefers-reduced-motion`, and scrolling the list no longer carries on into the page behind the panel.",
    ],
    date: "2026-12-16",
    fixed: [
      "Tab moves past the category field. A hidden input beside it sent the focus straight back, so the keyboard could not get from the filters to the search field or the list.",
      "The search and category fields show a focus ring. An inline style had turned it off.",
      "Clearing the level or category filter, or removing a chip, keeps the keyboard focus in the panel. It used to fall back to the page.",
      "Hovering a row, a button or a level toggle changes its background or border, not its brightness. Brightening a badge took its white text under 4.5:1.",
      "The outline of a text field has 3:1 against the panel, where it was close to the panel's colour.",
      'With no categories yet, the category box says so at full strength instead of a half-faded "Category…".',
      "An Error in a record's data keeps its own fields, such as `code`, and an `AggregateError` keeps its `errors`.",
    ],
    headline:
      "The panel can be used from the keyboard end to end, and it passes an automated WCAG 2 AA check in every state.",
    prs: [32, 34],
    url: release("0.4.7"),
    version: "0.4.7",
  },
  {
    added: [],
    breaking: [],
    bump: "patch",
    changed: [
      "`engines.node` is `>=20` instead of `>=24`. The package runs in the browser, so the Node 24 minimum only blocked installs in projects on an older Node.",
    ],
    date: "2026-10-25",
    fixed: [],
    headline: "Installs on Node 20 and later.",
    prs: [26, 27],
    url: release("0.4.6"),
    version: "0.4.6",
  },
  {
    added: [
      'The package root is marked `"use client"` for React Server Components. `/sink` stays server-safe.',
      "A `default` export condition, so Node 24 can `require()` the package.",
    ],
    breaking: [],
    bump: "patch",
    changed: [
      "`@base-ui-components/react@1.0.0-rc.0` is replaced by the stable `@base-ui/react` 1.x.",
      "A record's detail JSON is built once instead of on every mount.",
    ],
    date: "2026-10-23",
    fixed: [
      "The collapsed sidebar is `inert`, so Tab and screen readers skip its hidden controls.",
      "Panel text has at least 4.5:1 contrast and icons 3:1. The warning badge uses dark text, the greys and the accent are lighter, and inactive level toggles, the caller column and the chip remove button no longer fade.",
      'Only `@logtape/*` and devtools frames are skipped when finding a log\'s caller, matched on the file path. Your own files and functions with "logtape" in the name now show up as the caller.',
    ],
    headline:
      'The collapsed sidebar is out of the tab order, panel text meets WCAG AA contrast, and the package root is marked `"use client"`.',
    prs: [22, 24],
    url: release("0.4.5"),
    version: "0.4.5",
  },
  {
    added: [],
    breaking: [],
    bump: "patch",
    changed: [
      "The copy has size limits: nesting deeper than 8 levels, entries past the first 100 of an object, array, Map or Set, strings past 10,000 characters, and anything past 5,000 values per record become `[Truncated: …]` markers. One huge payload no longer costs its full size for every buffered record.",
      "An object with a `toJSON` method is stored as what `toJSON` returns, so values that keep their data in private fields still show up. `toJSON` runs when the value is logged rather than when the panel first displays it.",
      "Functions, DOM nodes and binary data become short descriptions such as `[HTMLButtonElement]`.",
    ],
    date: "2026-10-23",
    fixed: [
      "Interpolated message values are copied when they are logged, as properties already were. Changing an object after logging it no longer changes what the panel shows, and the store no longer keeps large objects such as DOM nodes alive.",
      "The copy keeps `Date`, `Map`, `Set`, `RegExp` and `Error` values, including an error's custom fields such as `code` and `AggregateError.errors`.",
    ],
    headline: "Message values are copied when they are logged, and the copy has size limits.",
    prs: [20, 21],
    url: release("0.4.4"),
    version: "0.4.4",
  },
  {
    added: [],
    breaking: [],
    bump: "patch",
    changed: [],
    date: "2026-10-23",
    fixed: [
      "Stack capture turns off in production browser builds. The `NODE_ENV` check was written so that Vite and webpack could not replace it, so it was always false in the browser and every log paid for a stack trace. If you rely on `caller` in a production build, set `forceStackTrace: true`.",
      "Logs that arrive while the panel is paused keep their `caller`. Pausing used to unsubscribe the panel, so the sink stopped capturing stacks until Resume.",
      "Server rendering shows an empty panel instead of reading the process-wide store, which on a server can hold other requests' logs. The client fills the panel in after hydration.",
      "Selected category filters stay visible after Clear, or once their records are evicted, so they can still be removed. Before, the chips disappeared but the filter kept hiding new logs.",
    ],
    headline:
      "Stack capture turns off in production builds, and logs that arrive while paused keep their caller.",
    prs: [17, 18],
    url: release("0.4.3"),
    version: "0.4.3",
  },
  {
    added: [],
    breaking: [],
    bump: "patch",
    changed: [
      "Pausing the panel unsubscribes it from the store, so a busy logger no longer re-renders the panel until Resume.",
      "Filtering and search use a precomputed `categoryKey` and a lazy `messageSearchText`. Both fields are optional, so records built by hand still work.",
      "`@tanstack/pacer` is updated to `^0.22.0`.",
      "The published build is minified and ships without sourcemaps.",
    ],
    date: "2026-10-04",
    fixed: [],
    headline: "A paused panel stops re-rendering, and filtering does less work for each record.",
    prs: [7, 8],
    url: release("0.4.2"),
    version: "0.4.2",
  },
  {
    added: [],
    breaking: [],
    bump: "patch",
    changed: [
      "The optional peers are caret-bounded: `@logtape/logtape` `^2.0.0` and `@tanstack/react-devtools` `^0.9.0`. LogTape 3, or DevTools 0.10 with its change to how props reach a plugin, can no longer be pulled in automatically.",
      "The package declares `engines.node` `>=24.0.0`. 0.4.6 lowers it to `>=20`.",
    ],
    date: "2026-10-04",
    fixed: ["A record with an unknown log level no longer crashes the expanded detail pane."],
    headline: "No crash on an unknown log level, and peer ranges with an upper bound.",
    prs: [5, 6],
    url: release("0.4.1"),
    version: "0.4.1",
  },
  {
    added: [
      "`createDevtoolsSink` returns a `DevtoolsSink` (`Sink & Disposable`). LogTape disposes sinks when its configuration is reset, and a disposed sink stops writing to its store.",
      "`LogStore` gains an optional `getMaxRecords()`.",
      "The published package includes its LICENSE file.",
    ],
    breaking: [],
    bump: "minor",
    changed: [
      "`createLogTapeDevtoolsPlugin` returns `TanStackDevtoolsReactPlugin` from `@tanstack/react-devtools`, so a change in the host's plugin shape fails this package's typecheck instead of your app.",
      "`@logtape/logtape` is an optional peer dependency. The package only imports its types, so store-only use no longer needs it installed.",
      "With `maxRecords: 0` the sink skips a record instead of cloning it and then dropping it.",
      "`messageText` is rendered on first access (search or display) instead of on every log call.",
      "`@base-ui-components/react` is pinned to the exact release candidate the plugin is tested against.",
    ],
    date: "2026-09-03",
    fixed: [
      "The panel keeps following new logs once the store has reached `maxRecords`. It used to stop scrolling when the buffer filled up.",
      "No render crash when the list shrinks after Clear or a narrower filter, and auto-follow comes back after Clear if you had scrolled up.",
      "`maxRecords` is normalised to a non-negative integer. A fractional value no longer turns the limit off. `NaN` or a negative value keeps no records, like `0`, and no longer leaves the store stuck: `setMaxSize()` with a valid number works afterwards.",
      "Error objects, Maps, Sets, BigInts, symbols and functions are readable in the Data pane instead of `{}` or `[object Object]`. Shared references that are not circular are no longer marked `[Circular]`.",
      'A record with a log level this version does not know is shown with the "info" colours and the raw level as its label, instead of crashing the panel.',
      "Keyboard focus is visible on toolbar controls and inputs, the search and category inputs have accessible names, and level toggles report `aria-pressed` only for the levels you selected.",
      "The debug and info badges are darker, so their white text has 4.5:1 contrast.",
      "Log rows are memoised, and the time formatter is built once instead of for every row.",
    ],
    headline:
      "A sink that LogTape can dispose, a typed plugin factory, and a round of panel fixes.",
    prs: [4],
    url: release("0.4.0"),
    version: "0.4.0",
  },
  {
    added: [
      "`createLogTapeDevtools(options?)` returns `{ sink, plugin }` wired to one store, so the common setup is one call.",
      "The `@mugenlabs/logtape-devtools/sink` entry point has `createDevtoolsSink`, `createLogStore`, `defaultLogStore` and the types with no React in the bundle. Import from it in server entry points, workers and shared logging setup.",
    ],
    breaking: [
      "`DevtoolsSinkOptions.experimentalCaptureStackTrace` is now `captureStackTrace`. Its behaviour and its default (on in development) are unchanged.",
      "`createLogStore(maxSize?)` takes an options object: `createLogStore({ maxRecords: 5000 })`. The default is still 1000 records.",
      "`LogTapeDevtoolsPlugin`, the raw React component, is no longer exported. Use `createLogTapeDevtoolsPlugin()` or `createLogTapeDevtools()`.",
      "A `LogStore` must provide `hasListeners(): boolean`. A custom store needs to add it.",
    ],
    bump: "minor",
    changed: [
      "Store notifications are batched: a synchronous burst of log calls causes one re-render instead of one for each record.",
      "Records are held in a ring buffer, so adding one no longer copies the whole array.",
      "The log list is virtualised, so a panel with thousands of records renders only the visible rows.",
      "Stack capture is skipped while no panel is mounted, unless `forceStackTrace` is set.",
      "Log properties are cloned with `structuredClone` where it exists.",
    ],
    date: "2026-07-25",
    fixed: [],
    headline:
      "`createLogTapeDevtools()`, a React-free `/sink` entry point and a much faster log pipeline.",
    prs: [3],
    url: release("0.3.0"),
    version: "0.3.0",
  },
  {
    added: [],
    breaking: [],
    bump: "patch",
    changed: [],
    date: "2026-07-24",
    fixed: [
      "Log ids are generated for each sink, so two sinks that share a store no longer produce the same id.",
      "The toolbar's search debouncer is cancelled when the panel unmounts.",
    ],
    headline: "Log ids no longer collide when several sinks share a store.",
    prs: [2],
    url: release("0.2.1"),
    version: "0.2.1",
  },
  {
    added: [
      "A LogTape sink, an in-memory log store and a TanStack DevTools panel that lists the logs.",
    ],
    breaking: [],
    bump: "minor",
    changed: [],
    date: "2026-04-13",
    fixed: [],
    headline: "The first release.",
    prs: [1],
    url: release("0.2.0"),
    version: "0.2.0",
  },
];
