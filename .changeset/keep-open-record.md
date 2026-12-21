---
"@mugenlabs/logtape-devtools": patch
---

A log you open stays open until you close it or press Clear.

- The pane closed by itself when a filter or a search hid the log's row, and when the store reached its limit and dropped the log while you were reading it.
- The README's example of a LogTape setup without React imports from `@mugenlabs/logtape-devtools/sink`. It imported from the package root, which pulls in React.
