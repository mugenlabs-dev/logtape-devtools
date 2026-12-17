---
"@mugenlabs/logtape-devtools": minor
---

A new look for the panel, after TanStack Query's devtools, and a light theme.

- The panel is light or dark with TanStack DevTools, and changes when their theme does. It was dark only.
- The controls are two rows above the logs, in place of the sidebar: the levels, each with a count of its logs, and how many logs are shown; then search, the category filter, Pause and Clear. There is no "Hide controls" button any more, since the controls no longer take the list's width.
- A log you click opens in a pane beside the list, in place of unfolding under its row. The pane has the message, the level, the time, the category, the caller and the data, coloured as JSON. In a panel narrower than 560px the pane takes the list's place, with a "Logs" button to go back.
- Each row starts with its level as a coloured cell.

`plugin.render` is now a function, which TanStack DevTools call with their theme. It was an element. Nothing changes if you pass the plugin to `<TanStackDevtools plugins={[plugin]} />`.
