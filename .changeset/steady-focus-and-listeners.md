---
"@mugenlabs/logtape-devtools": patch
---

Fixes to the panel's focus and scrolling, the store's listeners, and copied Maps and Sets.

- In a narrow panel, going back from a log puts the focus on its row. It stayed on the page, and the next log then took it from wherever you had moved it, such as the search field.
- The list follows new logs again after you scroll back to its end with the keyboard focus on a row and then leave the list.
- A store listener that throws no longer stops the other listeners, the panel included, from hearing about a change. Its error is still reported as uncaught.
- Subscribing the same function to a store twice makes two subscriptions. Ending one ended both.
- A logged Map or Set keeps every entry when its keys or entries look the same once copied, such as functions without a name. Later ones are numbered: `[Function anonymous] (2)`.
