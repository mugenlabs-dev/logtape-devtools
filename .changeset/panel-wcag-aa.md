---
"@mugenlabs/logtape-devtools": patch
---

- Tab moves past the category field. A hidden input beside it sent the focus straight back, so the keyboard could not get from the filters to the search field or the list.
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
