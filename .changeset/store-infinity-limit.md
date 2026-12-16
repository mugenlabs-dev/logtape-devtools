---
"@mugenlabs/logtape-devtools": patch
---

`createLogStore({ maxRecords: Infinity })` and `setMaxSize(Infinity)` keep every record. They used to keep none, because a limit that was not finite was read as `0`.
