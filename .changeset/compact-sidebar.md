---
"@mugenlabs/logtape-devtools": patch
---

The sidebar fits the panel TanStack DevTools 0.10 gives it at its default height, where the category button was cut off and the search field was out of view. The count is on one line, Pause and Clear sit side by side, the level toggles are in one row, and Search is above Category, so the categories you pick are listed at the bottom and no longer push the search field down. The panel also sets its own `box-sizing`, so its layout no longer depends on the host page's CSS reset. The README's screenshot shows the new layout.
