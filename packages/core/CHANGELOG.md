# @mugenlabs/logtape-devtools

## 0.5.2

### Patch Changes

- b2f12e9: Fixes to the panel's focus and scrolling, the store's listeners, and copied Maps and Sets.
  
  - In a narrow panel, going back from a log puts the focus on its row. It stayed on the page, and the next log then took it from wherever you had moved it, such as the search field.
  - The list follows new logs again after you scroll back to its end with the keyboard focus on a row and then leave the list.
  - A store listener that throws no longer stops the other listeners, the panel included, from hearing about a change. Its error is still reported as uncaught.
  - Subscribing the same function to a store twice makes two subscriptions. Ending one ended both.
  - A logged Map or Set keeps every entry when its keys or entries look the same once copied, such as functions without a name. Later ones are numbered: `[Function anonymous] (2)`.

## 0.5.1

### Patch Changes

- 01c6778: A log you open stays open until you close it or press Clear.
  
  - The pane closed by itself when a filter or a search hid the log's row, and when the store reached its limit and dropped the log while you were reading it.
  - The README's example of a LogTape setup without React imports from `@mugenlabs/logtape-devtools/sink`. It imported from the package root, which pulls in React.

## 0.5.0

### Minor Changes

- 92b6084: A new look for the panel, after TanStack Query's devtools, and a light theme.
  
  - The panel is light or dark with TanStack DevTools, and changes when their theme does. It was dark only.
  - The controls are two rows above the logs, in place of the sidebar: the levels, each with a count of its logs, and how many logs are shown; then search, the category filter, Pause and Clear. There is no "Hide controls" button any more, since the controls no longer take the list's width.
  - A log you click opens in a pane beside the list, in place of unfolding under its row. The pane has the message, the level, the time, the category, the caller and the data, coloured as JSON. In a panel narrower than 560px the pane takes the list's place, with a "Logs" button to go back.
  - Each row starts with its level as a coloured cell.
  
  `plugin.render` is now a function, which TanStack DevTools call with their theme. It was an element. Nothing changes if you pass the plugin to `<TanStackDevtools plugins={[plugin]} />`.

## 0.4.12

### Patch Changes

- 3741b31: A level toggle switches its fill and its text at once and fades only its border. The fade from a lit chip to an unlit one passed through colours under 4.5:1: halfway, the warning chip was brown on brown.

## 0.4.11

### Patch Changes

- a0cb300: The sidebar fits the panel TanStack DevTools 0.10 gives it at its default height, where the category button was cut off and the search field was out of view. The count is on one line, Pause and Clear sit side by side, the level toggles are in one row, and Search is above Category, so the categories you pick are listed at the bottom and no longer push the search field down. The panel also sets its own `box-sizing`, so its layout no longer depends on the host page's CSS reset. The README's screenshot shows the new layout.

## 0.4.10

### Patch Changes

- 5cf6c23: Accept `@tanstack/react-devtools` 0.10 as a peer (`^0.9.0 || ^0.10.0`), so installs with the current TanStack DevTools no longer report an unmet peer. Update the `@tanstack/pacer` dependency to 0.23 and `@tanstack/react-virtual` to 3.15. The README's screenshot shows the panel as it is now, inside TanStack DevTools 0.10.

## 0.4.9

### Patch Changes

- c231b8f: - The category filter is a button that opens a list with its own search field. The button says "All categories" or how many are chosen, and the chosen ones sit under it as chips. Before, the search field was in the sidebar, and while its list was open the rest of the page was hidden from screen readers.
  - In the category list, the option the arrow keys or the pointer are on has a background. It had none, so the keyboard gave no sign of which option Enter would pick.
  - The placeholder of the search fields has 4.5:1 against the panel. The browser's own grey was under it.

## 0.4.8

### Patch Changes

- 036046e: - In a narrow panel a row keeps its category and its message. The caller gives way first and is left out of a list under 420px wide, and the time is left out under 340px. Both are still in the open row's detail. Before, the message was squeezed to nothing and the row ran past the edge of the list.
  - While the keyboard focus is on a row, the list stays where it is. New logs wait below and the list catches up when the focus leaves it. Following them used to scroll the focused row out of the list, which dropped the focus to the page.
  - When the focused row goes away, because its record was evicted or filtered out, the focus moves to a row that is still there.
  - An open row names its detail with `aria-controls`.
- edb4e1a: The README has an Upgrading section, listing the changes since 0.3 that can need action when you update.
- b654132: `createLogStore({ maxRecords: Infinity })` and `setMaxSize(Infinity)` keep every record. They used to keep none, because a limit that was not finite was read as `0`.
- 5330bfd: Built with tsup 9 and TypeScript 6. The API and the panel are unchanged.

## 0.4.7

### Patch Changes

- 630532c: - Tab moves past the category field. A hidden input beside it sent the focus straight back, so the keyboard could not get from the filters to the search field or the list.
  - The search and category fields show a focus ring. An inline style had turned it off, so the keyboard gave no sign of where it was.
  - Hovering a row, a button or a level toggle changes its background or border, not its brightness. Brightening a badge took its white text under 4.5:1.
  - The outline of a text field has 3:1 against the panel, where it was close to the panel's colour.
  - With no categories yet, the category box says so at full strength instead of a half-faded "Category…".
  - Level toggles, the "clear" links, the chip remove buttons and the compact Pause and Clear buttons are at least 24px in each direction.
  - Clearing the level or category filter, or removing a chip, keeps the keyboard focus in the panel. It used to fall back to the page.
  - A record's data can be scrolled from the keyboard when it is taller than its box.
  - Changing a filter or the search tells a screen reader how many logs are left. The level toggles are a named group, and they use the same three letters as the badges in the rows (`TRC`, `DBG`, `WRN`, `FTL`).
  - The list says "No logs match the filters" when the filters hide every log, where it said "No logs yet".
  - An Error in a record's data keeps its own fields, such as `code`, and an `AggregateError` keeps its `errors`.
  - A log from the root logger, which has no category, shows as `(root)` in its row, its detail and the category filter, where it was blank.
  - Times show milliseconds (`12:04:01.250`), and a record's detail shows the date too.
  - Transitions are off under `prefers-reduced-motion`, and scrolling the list no longer carries on into the page behind the panel.

## 0.4.6

### Patch Changes

- 600ca2d: Allow installs on Node 20 and later. The package runs in the browser, so the previous Node 24 minimum only blocked installs in projects on older Node versions.

## 0.4.5

### Patch Changes

- 3155a76: - Make the collapsed sidebar `inert`, so Tab and screen readers skip its hidden controls.
  - Raise panel text and icon contrast to WCAG AA (4.5:1 for text, 3:1 for icons). The warning badge now uses dark text, greys and the accent are lighter, and inactive level toggles, the caller column and the chip remove button no longer fade.
  - Skip only `@logtape/*` and devtools frames when finding a log's caller, matched on the file path. Your own files and functions with "logtape" in the name now show up as the caller.
  - Mark the package root `"use client"` for React Server Components. `/sink` stays server-safe.
  - Add a `default` export condition, so Node 24 can `require()` the package.
  - Move from `@base-ui-components/react@1.0.0-rc.0` to the stable `@base-ui/react` 1.x.
  - Build a record's detail JSON once instead of on every mount.

## 0.4.4

### Patch Changes

- 898dcb0: - Interpolated message values are now copied when they are logged, like properties already were. Changing an object after logging it no longer changes what the panel shows, and the store no longer keeps large objects such as DOM nodes alive.
  - The copy has size limits: nesting deeper than 8 levels, entries past the first 100 of an object, array, Map or Set, strings past 10,000 characters, and anything past 5,000 values per record become `[Truncated: …]` markers. A single huge payload can no longer cost its full size for every buffered record.
  - The copy keeps `Date`, `Map`, `Set`, `RegExp` and `Error` values, including an error's custom fields such as `code` and `AggregateError.errors`. Objects with a `toJSON` method are stored as what `toJSON` returns, so values that keep their data in private fields still show up. `toJSON` now runs when the value is logged rather than when the panel first displays it. Functions, DOM nodes and binary data become short descriptions such as `[HTMLButtonElement]`.

## 0.4.3

### Patch Changes

- 2b542d1: - Stack capture now really turns off in production browser builds. The `NODE_ENV` check was written so that Vite and webpack could not replace it, so it was always false in the browser and every log paid for a stack trace. If you rely on `caller` in a production build, set `forceStackTrace: true`.
  - Logs that arrive while the panel is paused keep their `caller`. Pausing used to unsubscribe the panel, so the sink stopped capturing stacks until Resume.
  - Server rendering shows an empty panel instead of reading the process-wide store, which on a server can hold other requests' logs. The client fills the panel in after hydration.
  - Selected category filters stay visible after Clear, or once their records are evicted, so they can still be removed. Before, the chips disappeared but the filter kept hiding new logs.

## 0.4.2

### Patch Changes

- 4c63c13: - Pausing the panel unsubscribes from the store so hot loggers no longer re-render the plugin/toolbar/virtualizer until Resume.
  - Filter/search uses precomputed `categoryKey` and lazy `messageSearchText` (optional fields; fixtures without them still work).
  - Update `@tanstack/pacer` to `^0.22.0`; published build is minified without sourcemaps (ESM + dts only).

## 0.4.1

### Patch Changes

- 234395c: - Unknown log levels no longer crash the expanded detail pane (same `getLevelColors` fallback already used by rows and badges).
  - Optional peers are now caret-bounded (`@logtape/logtape` `^2.0.0`, `@tanstack/react-devtools` `^0.9.0`) so a LogTape 3 or DevTools 0.10 plugin-prop change cannot be pulled in automatically. 0.10 changed how props are passed into plugins.
  - The published package now declares `engines.node` `>=24.0.0` (Node 24 Active LTS).

## 0.4.0

### Minor Changes

- 62a2815: Make the sink cheaper and disposable:

  - `createDevtoolsSink` now returns a `DevtoolsSink` (`Sink & Disposable`). LogTape disposes sinks when its configuration is reset, and a disposed sink stops writing to its store.
  - When the store has no capacity (`maxRecords: 0`) the sink skips normalisation entirely instead of cloning every record and then dropping it. `LogStore` gains an optional `getMaxRecords()` used for this check.
  - `messageText` is rendered lazily on first access (search or display) instead of on every log call.

- 2491681: - `createLogTapeDevtoolsPlugin` now returns `TanStackDevtoolsReactPlugin` from `@tanstack/react-devtools`, so a change in the host plugin shape is caught by this package's typecheck rather than in consumer apps.
  - `@logtape/logtape` is now an optional peer dependency: the package only imports its types, so store-only consumers no longer need it installed.
  - The published package now includes its LICENSE file.

### Patch Changes

- 1245534: Darken the debug and info level badges so their white text meets the 4.5:1 WCAG contrast ratio.
- 948966e: Keep auto-following new logs once the store has reached `maxRecords`. Previously the panel stopped scrolling to new entries after the buffer filled up, because the record count no longer changed.
- c43da4e: Fix two log list edge cases: a render crash when the list shrinks (after Clear or a narrowing filter) while the virtualizer still holds keys for old indices, and auto-follow staying off after Clear if the user had scrolled up before.
- d08ce35: Normalise `maxRecords` to a non-negative integer. A fractional value no longer disables the capacity limit, and `NaN` or a negative value no longer leaves the store silently dropping every record.
- 9987a58: Pin `@base-ui-components/react` to the exact release candidate the plugin is tested against, instead of a caret range that could resolve to a newer, incompatible release candidate.
- c54c8a5: Render Error objects, Maps, Sets, BigInts, symbols and functions readably in the Data pane instead of showing `{}` or collapsing the whole properties object to `[object Object]`. Circular references are still marked `[Circular]`, but shared non-circular references are no longer mislabelled.
- 783a3b0: Render records with a log level this version does not know about (possible with newer LogTape releases) using the "info" colours and the raw level as the badge label, instead of crashing the panel.
- 08ab494: Accessibility and rendering fixes in the panel: keyboard focus is visible again on toolbar controls and inputs, the search and category inputs have accessible names, level toggles only report `aria-pressed` for levels the user actually selected, log rows are memoised, and the time formatter is built once instead of per row.

## 0.3.0

### Minor Changes

- e3d8dd2: New `createLogTapeDevtools()` factory, a React-free `/sink` entry point, and a much faster log pipeline.

  **Breaking changes**

  - `DevtoolsSinkOptions.experimentalCaptureStackTrace` is now `captureStackTrace`. Behaviour and the `true`-in-dev default are unchanged; the option is still marked `@experimental` in its JSDoc. `forceStackTrace` is unchanged.
  - `createLogStore(maxSize?)` now takes an options object: `createLogStore({ maxRecords: 5000 })`. The default is still 1000 records.
  - `LogTapeDevtoolsPlugin` (the raw React component) is no longer exported. Use `createLogTapeDevtoolsPlugin()` or the new `createLogTapeDevtools()` instead.
  - `LogStore` implementations must now provide `hasListeners(): boolean`. Custom stores need to add it.

  **New**

  - `createLogTapeDevtools(options?)` returns `{ sink, plugin }` pre-wired to a single store, so the common setup is one call:

    ```ts
    const { sink, plugin } = createLogTapeDevtools();
    ```

  - `@mugenlabs/logtape-devtools/sink` subpath export ships `createDevtoolsSink`, `createLogStore`, `defaultLogStore` and the types with no React in the bundle — import from it in server entry points, workers, or shared logging setup.

  **Performance**

  - Store notifications are batched: a synchronous burst of log calls now triggers a single re-render instead of one per record.
  - Records are held in a ring buffer, so appending is O(1) instead of copying the whole array per record; the snapshot array is rebuilt at most once per change.
  - The log list is virtualized, so panels with thousands of records only render the visible rows.
  - Stack trace capture is skipped entirely while no devtools panel is mounted (unless `forceStackTrace` is set), removing the per-log `new Error().stack` cost from apps in normal use.
  - Log properties are cloned with `structuredClone` when available, falling back to the previous JSON-based path.

## 0.2.1

### Patch Changes

- a49d3e4: Scope log ID generation per sink instance to prevent ID collisions when multiple sinks share a store, and cancel the toolbar search debouncer on unmount

## 0.2.0

### Minor Changes

- 7c08a91: initial release

### Patch Changes

- 7df60ce: update icons
- dfc19be: Fix release process
- ed92394: Fix
