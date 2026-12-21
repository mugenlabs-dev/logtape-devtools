# Contributing

Thanks for helping out. This document covers the repo layout, the commands you will need, and how releases work.

## Repo layout

This is a pnpm workspace monorepo.

| Path | Contents |
| --- | --- |
| `packages/core` | The published package, `@mugenlabs/logtape-devtools`. Source in `src/`, Storybook config in `.storybook/`, bundled with tsup |
| `apps/demo` | Demo and documentation site (Vite + React + TanStack Start), deployed at logtape-devtools.mugenlabs.dev. The build prerenders every page to HTML, and `scripts/csp-meta.mjs` then lists each page's inline scripts by hash in its Content-Security-Policy. Not published — it is in the Changesets ignore list |
| `e2e` | Playwright specs that drive the demo app and assert against a real DevTools panel |
| `scripts` | One-off repo scripts (e.g. OG image generation) |

Unit tests live next to the source they cover (`packages/core/src/**/*.test.ts`). Component tests are Storybook stories run through Vitest browser mode.

## Getting started

Requires Node 26 LTS (see `.nvmrc`) and pnpm >=10.

```bash
pnpm install
pnpm build      # build packages/core once
pnpm dev        # tsup --watch on packages/core
pnpm dev:demo   # demo site on http://localhost:3001
```

The demo consumes the package via `workspace:*` and imports its built output, so run `pnpm build` (or keep `pnpm dev` running) before or alongside `pnpm dev:demo`.

## Commands

All of these run from the repo root:

| Command | What it does |
| --- | --- |
| `pnpm build` | Builds `packages/core` with tsup |
| `pnpm dev` | Rebuilds the package on change |
| `pnpm dev:demo` | Runs the demo site on port 3001 |
| `pnpm typecheck` | Builds, then typechecks `packages/core` and `apps/demo` |
| `pnpm test` / `pnpm test:ci` | Unit tests (Vitest, jsdom), in watch mode or once |
| `pnpm test-storybook` | Storybook component tests (Vitest browser mode, Chromium) |
| `pnpm test:coverage` | Unit and Storybook tests with a coverage report in `coverage/`; CI fails if coverage drops below the thresholds in `vitest.config.ts` |
| `pnpm test:e2e` | Playwright end-to-end tests against the demo |
| `pnpm lint` / `pnpm lint:fix` | Biome check, with or without `--write` |
| `pnpm lint:package` | Checks the built package's `exports` and types with publint and are-the-types-wrong (run `pnpm build` first) |
| `pnpm readme:sync` | Regenerates the npm README (`packages/core/README.md`) and the site's `apps/demo/public/llms-full.txt` from the root `README.md`; CI fails if either is out of date |
| `pnpm audit:published` | Audits the dependencies users install with the library; fails CI on a moderate or higher advisory |
| `pnpm audit:workspace` | Audits the whole workspace, including the demo and dev tools; CI reports it without failing |
| `pnpm storybook` | Storybook dev server on port 6006 |
| `pnpm changeset` | Adds a changeset for your change |

`pnpm test:e2e` starts the demo itself via Playwright's `webServer` (reusing an existing server if port 3001 is already taken). The site's pages are prerendered, so a button or a scroll listener does nothing until React has hydrated: a test that acts on one right after `goto` retries the action with `expect(async () => { … }).toPass()`. To point it at an already-running instance or a preview deployment, set `BASE_URL`, e.g. `BASE_URL=http://localhost:3011 pnpm test:e2e`.

## Before opening a PR

```bash
pnpm lint:fix
pnpm typecheck
pnpm test:ci
```

Run `pnpm test-storybook` and `pnpm test:e2e` too if you touched the panel UI. CI runs the same checks.

CI also typechecks `packages/core` and runs the unit and Storybook tests against the oldest and the newest versions the peer ranges in `packages/core/package.json` allow (React 18 and 19, `@logtape/logtape` 2.0 and the latest 2.x, and so on). `scripts/pin-peer-versions.mjs` reads those ranges, so changing a peer range changes what gets tested. To reproduce a failure locally, run `node scripts/pin-peer-versions.mjs oldest` (or `latest`) and `pnpm install --no-frozen-lockfile`, then revert `package.json`, `packages/core/package.json` and `pnpm-lock.yaml` when you're done.

## Releases

Releases are driven by [Changesets](https://github.com/changesets/changesets).

1. Make your change on a branch.
2. Run `pnpm changeset`, pick `@mugenlabs/logtape-devtools`, choose the bump (patch / minor / major), and write a short user-facing description. This writes a markdown file into `.changeset/` — commit it with your PR.
3. Open the PR. Any PR that changes package behaviour should include a changeset; docs-only or demo-only changes do not need one.
4. Once merged to `main`, the release workflow opens (or updates) a "Version Packages" PR that consumes the pending changesets, bumps the version, and updates the changelog.
5. Merging that release PR publishes to npm through [trusted publishing](https://docs.npmjs.com/trusted-publishers), so no npm token is stored in the repo.

The demo app is ignored by Changesets and is never versioned or published.

The site's [changelog](https://logtape-devtools.mugenlabs.dev/changelog) is kept by hand in two files, newest entry first:

- `apps/demo/src/content/changelog-package.ts`: add an entry when a version is published. Take the changes from `packages/core/CHANGELOG.md`, write them for someone upgrading, and use the npm publish date.
- `apps/demo/src/content/changelog-website.ts`: add an entry when a change a visitor can notice reaches production.

## Accessibility

The panel is held to WCAG 2 AA by tests, so a change that breaks it fails CI:

- **Every story** ends with an [axe](https://github.com/dequelabs/axe-core) check (`packages/core/.storybook/accessibility.ts`), run by `pnpm test-storybook`. The panel has a dark and a light palette, and the check runs in both: it repaints the story in each. It checks what the story shows, and any popup the story leaves open (a popup is drawn at the end of the page, outside the story), then checks contrast again with the pointer on each control of the story in turn, because a hover changes colours. There is nothing to add to a story for this, and no way to switch it off for one.
- **Every text colour** in `packages/core/src/plugin/theme.ts` is checked against each surface it is drawn on, at 4.5:1, in the dark and the light palette (`theme.test.ts`). A new colour, or an existing one on a new surface, needs a line there. So does a shape that marks a control out without text, such as a field's outline, at 3:1: axe has no rule for those.
- **The panel in the demo** is checked with axe in the dark and the light theme of the devtools, with logs, an open record, filters on, the category list open and the stream paused (`e2e/accessibility.test.ts`). The same file drives the panel with real key presses: a story's Tab is simulated and does not behave like a browser's around a popup.
- **Every page of the site** is checked with axe in the light and the dark theme, in the same file. A new page needs a line in its `SITE_PAGES`.

The story check only sees the states that stories show. A new state of the panel (a new control, notice, badge or mode) needs a story that ends in that state. Do not lower the opacity of text to show that something is off or unused, and do not change a control's colours with a CSS `filter` on hover: both take text under 4.5:1, and axe cannot see a filter. Say it in words, and change a border or a surface the theme test covers.

## Conventions

- **Formatting and linting**: [Biome](https://biomejs.dev) with the [Ultracite](https://www.ultracite.ai) preset (`biome.jsonc`), 100-column lines. Run `pnpm lint:fix` rather than hand-formatting. `pnpm install` sets `core.hooksPath` to `.githooks/` (unless you already set your own hooks path, or there's no git checkout); the `pre-push` hook runs `pnpm lint` so a format drift fails before CI. `git push --no-verify` skips it, and CI still runs the same check.
- **TypeScript**: strict, ESM only. Public API surface is re-exported from `packages/core/src/index.ts` (and the React-free `src/sink-entry.ts` for the `/sink` subpath) — add new exports there.
- **Tests**: [Vitest](https://vitest.dev). Unit tests are colocated with their source. Behaviour changes should come with a test. A new state of the panel comes with a story, which is what checks its accessibility (see [Accessibility](#accessibility)).
- **Keep the docs in sync**: the public API is documented in three places — the root `README.md` (`pnpm readme:sync` copies it to `packages/core/README.md` for npm), the docs site (`apps/demo/src/pages/docs-page.tsx`), and the JSDoc on the exported functions. Update all three when an option changes.
- **Commits**: no strict convention enforced; a clear imperative subject line is enough.
