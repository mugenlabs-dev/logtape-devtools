---
"@mugenlabs/logtape-devtools": patch
---

- In a narrow panel a row keeps its category and its message. The caller gives way first and is left out of a list under 420px wide, and the time is left out under 340px. Both are still in the open row's detail. Before, the message was squeezed to nothing and the row ran past the edge of the list.
- While the keyboard focus is on a row, the list stays where it is. New logs wait below and the list catches up when the focus leaves it. Following them used to scroll the focused row out of the list, which dropped the focus to the page.
- When the focused row goes away, because its record was evicted or filtered out, the focus moves to a row that is still there.
- An open row names its detail with `aria-controls`.
