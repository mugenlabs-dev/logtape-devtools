/*
 * This oracle owns the log store: which records a read returns after any
 * sequence of logs, clears and limit changes, when a read returns a new array,
 * and how often a subscriber is told. It owns `src/store.ts`.
 *
 * ```ts
 * const store = createLogStore({ maxRecords: 2 });
 * store.subscribe(render);
 * store.addRecord(a); store.addRecord(b); store.addRecord(c);
 * // → render is called once, after the three calls
 * store.getSnapshot();   // → [b, c]: the oldest record went
 * store.getSnapshot();   // → the same array as the line above
 * store.setMaxSize(1);   // → [c], in a new array, and render is called again
 * store.setMaxSize(5);   // → still [c], in the same array, and render is not called
 * ```
 *
 * Why is this hard? The store keeps its records in a ring: once it is full a
 * new record overwrites the oldest slot, and the first record is no longer at
 * the start of the buffer. A limit change has to unwind that. The panel reads
 * the store through React's `useSyncExternalStore`, which shows stale logs when
 * a changed store returns the array it returned before, and renders without
 * end when an unchanged store returns a new one.
 *
 * Three parts decide the result. The limit is how many records the store
 * keeps. A read is one `getSnapshot` call. A turn is a run of calls with no
 * pause between them: subscribers are told in a microtask, so a turn is told
 * once however many calls it holds.
 *
 * The newest records, oldest first: for every sequence of logs, clears and
 * limit changes, a read returns the records logged since the last clear, less
 * the oldest ones over the limit, in the order they were logged. `LogStore`
 * JSDoc: `addRecord` "Appends a record, evicting the oldest one when the max
 * size is reached", `getSnapshot` "Returns the current records, oldest first",
 * `setMaxSize` "Updates the maximum number of retained records, trimming if
 * needed". README, Options: `maxRecords` is the "Maximum number of records to
 * retain. `0` disables buffering entirely".
 *
 * One array until the store changes: a read returns the array the read before
 * it returned when no record was logged, cleared or trimmed in between, and
 * another array when one was. An array a read returned never changes
 * afterwards. `getSnapshot` JSDoc: "The reference is stable until the store
 * changes, which makes it safe to use with `useSyncExternalStore`."
 *
 * One notification for a turn: a listener that is subscribed while the store
 * changes, and still is when the turn ends, is told once. A turn that changes
 * nothing tells nobody, and a listener that left is not told. `LogStore`
 * JSDoc: "a synchronous burst of `addRecord` calls results in a single
 * notification", and `hasListeners` is "Whether anything is currently
 * subscribed to the store".
 *
 * The model reads only the plan: it keeps a list of record numbers and the
 * limit, and applies each step to them. The driver runs the same steps on a
 * store from `createLogStore`, with two listeners that count their calls, and
 * waits for the microtasks at the end of each turn.
 *
 * Limits. Limits come from the vocabulary below, with the number of records
 * each one keeps written out by hand. Histories are short, so the default
 * limit of 1000 is never reached. Clearing a store that is already empty
 * notifies, by the JSDoc of `clear`; whether the next read returns a new array
 * then is not judged. A listener that subscribes after the last change of a
 * turn may or may not be told; only that it is told at most once is judged.
 * Subscribing one function twice is not driven. What a record holds is the
 * sink's business and not judged here.
 */
import type { Observation, Verdict } from "@tanstack/oracles";
import { differs, oracleProperty, pass, violation } from "@tanstack/oracles";
import fc from "fast-check";
import { createLogStore } from "./store";
import type { DevtoolsLogRecord } from "./types";

// ---------------------------------------------------------------------------
// Histories: an initial limit, then turns of steps
// ---------------------------------------------------------------------------

/**
 * Each limit with the number of records a store keeps under it, written by
 * hand. A fraction keeps the whole records under it, and a limit that is not a
 * count keeps none (`store.test.ts`: "does not wedge the buffer on a NaN or
 * negative maxRecords"). `Infinity` is a limit nothing reaches, so every
 * record is kept. `default` is `createLogStore()` with no options.
 */
const LIMITS: Record<string, { keeps: number; value: number | undefined }> = {
  "-1": { keeps: 0, value: -1 },
  "0": { keeps: 0, value: 0 },
  "1": { keeps: 1, value: 1 },
  "2": { keeps: 2, value: 2 },
  "2.7": { keeps: 2, value: 2.7 },
  "3": { keeps: 3, value: 3 },
  "5": { keeps: 5, value: 5 },
  default: { keeps: 1000, value: undefined },
  Infinity: { keeps: Number.POSITIVE_INFINITY, value: Number.POSITIVE_INFINITY },
  NaN: { keeps: 0, value: Number.NaN },
};

const SET_LIMITS = Object.keys(LIMITS).filter((name) => name !== "default");

type Kind = "add" | "clear" | "leave" | "limit" | "listen" | "read";

/** Every step has the three fields, so a history is plain data fast-check can shrink. */
interface Step {
  kind: Kind;
  /** The new limit of a `limit` step: a name from `LIMITS`. */
  to: string;
  /** The listener of a `listen` or `leave` step. */
  who: 0 | 1;
}

interface History {
  /** The limit the store is created with: a name from `LIMITS`. */
  initial: string;
  /** Each turn is a run of steps with no pause; microtasks run between turns. */
  turns: Step[][];
}

const stepArbitrary: fc.Arbitrary<Step> = fc.record({
  kind: fc.oneof(
    { arbitrary: fc.constant<Kind>("add"), weight: 6 },
    { arbitrary: fc.constant<Kind>("read"), weight: 3 },
    { arbitrary: fc.constant<Kind>("limit"), weight: 2 },
    { arbitrary: fc.constant<Kind>("clear"), weight: 1 },
    { arbitrary: fc.constant<Kind>("listen"), weight: 1 },
    { arbitrary: fc.constant<Kind>("leave"), weight: 1 }
  ),
  to: fc.constantFrom(...SET_LIMITS),
  who: fc.constantFrom<0 | 1>(0, 1),
});

const MAX_TURNS = 5;
const MAX_STEPS = 8;

const historyArbitrary: fc.Arbitrary<History> = fc.record({
  initial: fc.constantFrom(...Object.keys(LIMITS)),
  turns: fc.array(fc.array(stepArbitrary, { maxLength: MAX_STEPS }), {
    maxLength: MAX_TURNS,
    minLength: 1,
  }),
});

// ---------------------------------------------------------------------------
// The model: what each read and each turn owes, from the plan alone
// ---------------------------------------------------------------------------

const EVICTS = "a log evicts the oldest record";
const DISCARDS = "a log is discarded under a limit of 0";
const TRIMS = "a new limit trims records";
const GROWS = "the limit grows after a full store evicted a record";
const UNBOUNDED = "a log is kept under a limit of Infinity";
const BURST = "a subscribed listener sees two changes in one turn";
const QUIET = "a subscribed listener sees a turn that changes nothing";

interface Read {
  /** The limit, as text: `Infinity` is not data an observation can carry. */
  cap: string;
  ids: string[];
  listening: boolean;
  /** Whether the array is the one the read before returned; null where no claim is made. */
  ref: "new" | "same" | null;
}

interface Expectation {
  reads: Read[];
  states: string[];
  /** How often each listener is told in each turn; null where only "at most once" is owed. */
  told: (number | null)[][];
}

const model = (plan: History): Expectation => {
  const states = new Set<string>();
  const reads: Read[] = [];
  const told: (number | null)[][] = [];
  const subscribed = [false, false];
  let cap = LIMITS[plan.initial]?.keeps ?? 0;
  let kept: string[] = [];
  let logged = 0;
  // Since the read before: did the records change, and was an empty store cleared?
  let changed = false;
  let unclear = false;
  // Since the last limit change or clear: did a log evict a record?
  let evicted = false;

  const read = (): void => {
    let ref: Read["ref"] = "same";
    if (reads.length === 0 || (unclear && !changed)) {
      ref = null;
    } else if (changed) {
      ref = "new";
    }
    reads.push({ cap: String(cap), ids: [...kept], listening: subscribed.some(Boolean), ref });
    changed = false;
    unclear = false;
  };

  for (const turn of plan.turns) {
    // How many steps of this turn changed the store, and who was subscribed at one.
    let changes = 0;
    const present = [false, false];
    const change = (): void => {
      changes += 1;
      for (const listener of [0, 1]) {
        present[listener] ||= subscribed[listener] === true;
      }
      if (changes > 1 && subscribed.some(Boolean)) {
        states.add(BURST);
      }
    };

    for (const step of turn) {
      if (step.kind === "add") {
        const id = `r${logged}`;
        logged += 1;
        if (cap === 0) {
          states.add(DISCARDS);
          continue;
        }
        if (kept.length === cap) {
          states.add(EVICTS);
          evicted = true;
          kept = kept.slice(1);
        }
        if (cap === Number.POSITIVE_INFINITY) {
          states.add(UNBOUNDED);
        }
        kept.push(id);
        changed = true;
        change();
      } else if (step.kind === "clear") {
        if (kept.length > 0) {
          changed = true;
        } else {
          unclear = true;
        }
        kept = [];
        evicted = false;
        // `clear` JSDoc: "Removes every record and notifies subscribers."
        change();
      } else if (step.kind === "limit") {
        const next = LIMITS[step.to]?.keeps ?? 0;
        if (next > cap && evicted && kept.length === cap) {
          states.add(GROWS);
        }
        cap = next;
        evicted = false;
        if (kept.length > cap) {
          states.add(TRIMS);
          kept = kept.slice(kept.length - cap);
          changed = true;
          change();
        }
      } else if (step.kind === "read") {
        read();
      } else {
        subscribed[step.who] = step.kind === "listen";
      }
    }

    if (changes === 0 && subscribed.some(Boolean)) {
      states.add(QUIET);
    }
    told.push(
      [0, 1].map((listener) => {
        if (changes === 0 || subscribed[listener] !== true) {
          return 0;
        }
        return present[listener] === true ? 1 : null;
      })
    );
  }
  // The driver reads once more when the last turn is over.
  read();

  return { reads, states: [...states], told };
};

const reached = (_plan: History, _trace: readonly Observation[], expected: Expectation): string[] =>
  expected.states;

// ---------------------------------------------------------------------------
// The driver: the same steps on a store, with two listeners that count
// ---------------------------------------------------------------------------

const record = (id: string): DevtoolsLogRecord => ({
  category: ["oracle"],
  id,
  level: "info",
  message: [id],
  messageText: id,
  properties: {},
  timestamp: 0,
});

type Observe = (checkpoint: string, value: unknown) => void;

/** The ids of an array a read returned. A slot with no record in it is named, not skipped. */
const idsOf = (snapshot: DevtoolsLogRecord[]): string[] =>
  Array.from(snapshot, (entry: DevtoolsLogRecord | undefined) => entry?.id ?? "(no record)");

/** Lets the notification a turn scheduled run. */
const endOfTurn = async (): Promise<void> => {
  await Promise.resolve();
  await Promise.resolve();
};

const driver = async (plan: History, observe: Observe): Promise<void> => {
  const limit = LIMITS[plan.initial]?.value;
  const store = limit === undefined ? createLogStore() : createLogStore({ maxRecords: limit });
  const counts = [0, 0];
  const leave: ((() => void) | undefined)[] = [undefined, undefined];
  const earlier: { ids: string[]; snapshot: DevtoolsLogRecord[] }[] = [];
  let logged = 0;

  const read = (): void => {
    const index = earlier.length;
    const snapshot = store.getSnapshot();
    const ids = idsOf(snapshot);
    const before = earlier.at(-1)?.snapshot;
    observe(`ids:${index}`, ids);
    if (before !== undefined) {
      observe(`ref:${index}`, snapshot === before ? "same" : "new");
    }
    observe(
      `intact:${index}`,
      earlier.every((past) => idsOf(past.snapshot).join() === past.ids.join())
    );
    observe(`cap:${index}`, String(store.getMaxRecords?.()));
    observe(`listening:${index}`, store.hasListeners());
    earlier.push({ ids, snapshot });
  };

  const apply = (step: Step): void => {
    if (step.kind === "add") {
      store.addRecord(record(`r${logged}`));
      logged += 1;
    } else if (step.kind === "clear") {
      store.clear();
    } else if (step.kind === "limit") {
      store.setMaxSize(LIMITS[step.to]?.value ?? 0);
    } else if (step.kind === "read") {
      read();
    } else if (step.kind === "listen") {
      // Subscribing one function twice is not driven.
      leave[step.who] ??= store.subscribe(() => {
        counts[step.who] = (counts[step.who] ?? 0) + 1;
      });
    } else {
      leave[step.who]?.();
      leave[step.who] = undefined;
    }
  };

  try {
    for (const [index, turn] of plan.turns.entries()) {
      counts[0] = 0;
      counts[1] = 0;
      for (const step of turn) {
        apply(step);
      }
      // biome-ignore lint/performance/noAwaitInLoops: one turn at a time, as the page runs them
      await endOfTurn();
      observe(`told:${index}`, [...counts]);
    }
    read();
  } catch (error) {
    // No step may throw; the history ends here and every law reports it.
    observe("threw", String(error));
  } finally {
    for (const unsubscribe of leave) {
      unsubscribe?.();
    }
  }
};

// ---------------------------------------------------------------------------
// The checks
// ---------------------------------------------------------------------------

const KEEPS = "the newest records, oldest first";
const STABLE = "one array until the store changes";
const TELLS = "one notification for a turn";

const valueAt = (trace: readonly Observation[], checkpoint: string): unknown =>
  trace.find((observation) => observation.checkpoint === checkpoint)?.value;

const firstVerdict = (verdicts: (Verdict | undefined)[]): Verdict =>
  verdicts.find((verdict) => verdict !== undefined) ?? pass;

/** A store call that throws breaks every law: the panel and the sink do not catch it. */
const threw = (trace: readonly Observation[], law: string): Verdict | undefined => {
  const error = valueAt(trace, "threw");
  return error === undefined
    ? undefined
    : violation("threw", `a call to the store threw: ${String(error)}`, law);
};

const checkKeeps = (
  _plan: History,
  trace: readonly Observation[],
  expected: Expectation
): Verdict =>
  firstVerdict([
    threw(trace, KEEPS),
    ...expected.reads.flatMap((read, index) => [
      differs(
        `cap:${index}`,
        KEEPS,
        valueAt(trace, `cap:${index}`),
        read.cap,
        "the store reports another limit than the one it was given"
      ),
      differs(
        `ids:${index}`,
        KEEPS,
        valueAt(trace, `ids:${index}`),
        read.ids,
        "a read did not return the newest records under the limit, oldest first"
      ),
    ]),
  ]);

const checkStable = (
  _plan: History,
  trace: readonly Observation[],
  expected: Expectation
): Verdict =>
  firstVerdict([
    threw(trace, STABLE),
    ...expected.reads.flatMap((read, index) => [
      differs(
        `intact:${index}`,
        STABLE,
        valueAt(trace, `intact:${index}`),
        true,
        "an array a read returned earlier was changed afterwards"
      ),
      read.ref === null
        ? undefined
        : differs(
            `ref:${index}`,
            STABLE,
            valueAt(trace, `ref:${index}`),
            read.ref,
            read.ref === "same"
              ? "nothing changed since the read before, and the read returned another array"
              : "the records changed since the read before, and the read returned the same array"
          ),
    ]),
  ]);

const checkTold = (
  expected: number | null,
  actual: unknown,
  checkpoint: string
): Verdict | undefined => {
  if (expected !== null) {
    return differs(
      checkpoint,
      TELLS,
      actual,
      expected,
      "a listener was not told once for a turn that changed the store, or was told for one that did not"
    );
  }
  return typeof actual === "number" && actual <= 1
    ? undefined
    : violation(checkpoint, "a listener was told more than once for one turn", TELLS, {
        actual,
        expected: "0 or 1",
      });
};

const checkTells = (
  _plan: History,
  trace: readonly Observation[],
  expected: Expectation
): Verdict =>
  firstVerdict([
    threw(trace, TELLS),
    ...expected.told.flatMap((turn, index) => {
      const counts = valueAt(trace, `told:${index}`);
      return turn.map((owed, listener) =>
        checkTold(owed, Array.isArray(counts) ? counts[listener] : undefined, `told:${index}`)
      );
    }),
    ...expected.reads.map((read, index) =>
      differs(
        `listening:${index}`,
        TELLS,
        valueAt(trace, `listening:${index}`),
        read.listening,
        "hasListeners does not say whether a listener is subscribed"
      )
    ),
  ]);

// ---------------------------------------------------------------------------
// Constructed and fixed histories
// ---------------------------------------------------------------------------

const aLog: Step = { kind: "add", to: "0", who: 0 };
const aRead: Step = { kind: "read", to: "0", who: 0 };
const limit = (to: string): Step => ({ kind: "limit", to, who: 0 });
const listen = (listener: 0 | 1): Step => ({ kind: "listen", to: "0", who: listener });

/** The known turns first, then generated ones up to the limit. */
const withKnown = (initial: string, known: Step[][], generated: History): History => ({
  initial,
  turns: [...known, ...generated.turns.slice(0, MAX_TURNS - known.length)],
});

const histories = {
  arbitrary: historyArbitrary,
  constructed: [
    {
      build: (generated: History): History =>
        withKnown("2", [[aLog, aLog, aRead, aRead, aLog, aRead]], generated),
      enters: [EVICTS],
      name: "a third log under a limit of 2",
    },
    {
      build: (generated: History): History => withKnown("0", [[aLog, aRead]], generated),
      enters: [DISCARDS],
      name: "a log under a limit of 0",
    },
    {
      build: (generated: History): History =>
        withKnown("5", [[aLog, aLog, aLog, aRead, limit("2"), aRead]], generated),
      enters: [TRIMS],
      name: "three logs, then a limit of 2",
    },
    {
      // After the fourth log the oldest record is in the middle of the buffer.
      build: (generated: History): History =>
        withKnown("3", [[aLog, aLog, aLog, aLog, limit("5"), aLog, aLog, aRead]], generated),
      enters: [EVICTS, GROWS],
      name: "a full store that evicted, then a higher limit",
    },
    {
      build: (generated: History): History =>
        withKnown("Infinity", [[aLog, aLog, aLog, aRead]], generated),
      enters: [UNBOUNDED],
      name: "three logs under a limit of Infinity",
    },
    {
      build: (generated: History): History =>
        withKnown("5", [[listen(0), aLog, aLog, aLog], [aRead]], generated),
      enters: [BURST, QUIET],
      name: "a listener, three logs in one turn, then a turn that only reads",
    },
  ],
  // Each fixed history is one defect the oracle found.
  fixed: [
    {
      history: { initial: "Infinity", turns: [[aLog, aLog, aRead]] },
      name: "a limit of Infinity kept no record",
    },
    {
      history: { initial: "2", turns: [[aLog, limit("Infinity"), aLog, aLog, aRead]] },
      name: "setting the limit to Infinity dropped every record",
    },
  ],
  fixedSeeds: [20_261_216],
  runs: 60,
  states: [EVICTS, DISCARDS, TRIMS, GROWS, UNBOUNDED, BURST, QUIET],
};

/** Rewrites one observation of a trace, or returns undefined when it is absent. */
const rewrite = (
  trace: readonly Observation[],
  checkpoint: string,
  value: unknown
): Observation[] | undefined =>
  trace.some((observation) => observation.checkpoint === checkpoint)
    ? trace.map((observation) =>
        observation.checkpoint === checkpoint ? { checkpoint, value } : observation
      )
    : undefined;

// ---------------------------------------------------------------------------
// The laws
// ---------------------------------------------------------------------------

oracleProperty<History, Expectation>({
  calibrations: [
    {
      corrupt: (trace) => rewrite(trace, "ids:2", ["r0", "r1"]),
      history: { constructed: "a third log under a limit of 2" },
      law: KEEPS,
      name: "the newest record is dropped where the oldest should be",
    },
    {
      corrupt: (trace) => rewrite(trace, "ids:1", ["r2", "r1"]),
      history: { constructed: "three logs, then a limit of 2" },
      law: KEEPS,
      name: "the records are newest first",
    },
    {
      corrupt: (trace) => rewrite(trace, "cap:0", "0"),
      history: { constructed: "three logs under a limit of Infinity" },
      law: KEEPS,
      name: "a limit of Infinity reported as 0",
    },
  ],
  check: checkKeeps,
  driver,
  histories,
  id: "store-newest-records-oldest-first",
  law: {
    authority:
      'LogStore JSDoc: addRecord "Appends a record, evicting the oldest one when the max size is reached"; getSnapshot "Returns the current records, oldest first"; setMaxSize "Updates the maximum number of retained records, trimming if needed"; getMaxRecords "The current retention limit. `0` means the store discards everything". README, Options: maxRecords is the "Maximum number of records to retain. `0` disables buffering entirely".',
    limits:
      "Limits come from a fixed vocabulary, with the number of records each keeps written by hand: a fraction keeps the whole records under it, NaN and a negative number keep none (store.test.ts), and Infinity keeps every record. Histories hold at most 40 logs, so the default limit of 1000 is never reached. What a record holds is not judged.",
    statement:
      "For every sequence of logs, clears and limit changes, a read returns the records logged since the last clear, less the oldest ones over the limit in force, in the order they were logged, and the store reports the limit in force.",
  },
  model,
  owns: ["src/store.ts"],
  reached,
});

oracleProperty<History, Expectation>({
  calibrations: [
    {
      corrupt: (trace) => rewrite(trace, "ref:1", "new"),
      history: { constructed: "a third log under a limit of 2" },
      law: STABLE,
      name: "a new array from a store that did not change",
    },
    {
      corrupt: (trace) => rewrite(trace, "ref:2", "same"),
      history: { constructed: "a third log under a limit of 2" },
      law: STABLE,
      name: "the same array from a store that evicted a record",
    },
    {
      corrupt: (trace) => rewrite(trace, "intact:1", false),
      history: { constructed: "three logs, then a limit of 2" },
      law: STABLE,
      name: "an array that was trimmed in place",
    },
  ],
  check: checkStable,
  driver,
  histories,
  id: "store-one-array-until-the-store-changes",
  law: {
    authority:
      'LogStore.getSnapshot JSDoc: "The reference is stable until the store changes, which makes it safe to use with `useSyncExternalStore`." React reads a snapshot more than once and compares the two with Object.is, so a snapshot it holds must not change either.',
    limits:
      "The store changes when a log is kept, when a clear removes a record, and when a new limit trims one. A clear of an empty store is not judged: by its JSDoc it notifies, and the array may or may not be new. A limit change that trims nothing, a log under a limit of 0, and subscribing are not changes.",
    statement:
      "For every sequence of steps, a read returns the array the read before it returned when the store did not change in between, and another array when it did; and an array a read returned holds the same records at every later read.",
  },
  model,
  owns: ["src/store.ts"],
  reached,
});

oracleProperty<History, Expectation>({
  calibrations: [
    {
      corrupt: (trace) => rewrite(trace, "told:0", [3, 0]),
      history: { constructed: "a listener, three logs in one turn, then a turn that only reads" },
      law: TELLS,
      name: "a listener told once for each log",
    },
    {
      corrupt: (trace) => rewrite(trace, "told:0", [0, 0]),
      history: { constructed: "a listener, three logs in one turn, then a turn that only reads" },
      law: TELLS,
      name: "a listener that is never told",
    },
    {
      corrupt: (trace) => rewrite(trace, "told:1", [1, 0]),
      history: { constructed: "a listener, three logs in one turn, then a turn that only reads" },
      law: TELLS,
      name: "a listener told about a turn that only read",
    },
    {
      corrupt: (trace) => rewrite(trace, "listening:0", false),
      history: { constructed: "a listener, three logs in one turn, then a turn that only reads" },
      law: TELLS,
      name: "a store that says nobody is subscribed",
    },
  ],
  check: checkTells,
  driver,
  histories,
  id: "store-one-notification-for-a-turn",
  law: {
    authority:
      'LogStore JSDoc: "Listener notifications are coalesced into a microtask, so a synchronous burst of `addRecord` calls results in a single notification"; clear "Removes every record and notifies subscribers"; subscribe "Registers a change listener. Returns an unsubscribe function."; hasListeners "Whether anything is currently subscribed to the store."',
    limits:
      "A turn ends when its microtasks have run; timers are not driven. A listener that subscribes after the last change of a turn is only held to at most one call. Two listeners, each subscribed at most once at a time. The order in which listeners are told is not judged.",
    statement:
      "For every sequence of turns, a listener that is subscribed at a step that changes the store or clears it, and is still subscribed when the turn ends, is called exactly once for that turn; a listener is not called for a turn with no such step, or after it unsubscribed; and hasListeners is true exactly while a listener is subscribed.",
  },
  model,
  owns: ["src/store.ts"],
  reached,
});
