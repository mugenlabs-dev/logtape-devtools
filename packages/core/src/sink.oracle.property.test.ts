/*
 * This oracle owns the sink: what a store holds after any sequence of logs, and
 * when a log carries the place it came from. It owns `src/sink.ts`.
 *
 * ```ts
 * const sink = createDevtoolsSink({ store });
 * sink(log);                  // → the store holds a copy of the log
 * log.properties.count = 2;   // → the copy still says 1
 * store.setMaxSize(0);
 * sink(log);                  // → nothing is held
 * sink[Symbol.dispose]();
 * store.setMaxSize(100);
 * sink(log);                  // → nothing is held, the sink is off
 * ```
 *
 * Why is this hard? The sink runs inside every log call of the app, so it puts
 * work off: the text of a message is made on the first read, and a stack is
 * taken only while a panel is open. Each shortcut depends on state that changes
 * between two logs, and a wrong one shows as a log that is missing, one that
 * changed after it was written, or a row with no place.
 *
 * A copy of every log: a log that reaches a live sink while its store keeps
 * records is held with its level, category, message, properties and time, as
 * they were when it was logged. A log to a disposed sink, or under a limit of
 * 0, is not held. `DevtoolsLogRecord` JSDoc: values are "copied at log time";
 * `DevtoolsSink` JSDoc: "a disposed sink stops writing to its store".
 *
 * An id for each record: no two records have the same id, also when two sinks
 * write to one store at the same time. README, Troubleshooting: "two sinks
 * sharing a store cannot collide even on identical timestamps".
 *
 * A caller when it was asked for: `DevtoolsSinkOptions` JSDoc says capture is
 * on by default, off "in production builds", "skipped while no devtools panel
 * is mounted", and that `forceStackTrace` captures in both cases but "only has
 * an effect when `captureStackTrace` is `true`".
 *
 * The model reads only the plan. The driver logs through a function compiled
 * with the file name of an app, so there is always a frame outside this package
 * to name, and changes the values of each log right after logging it.
 *
 * Limits. Messages and categories come from the vocabularies below, with the
 * text of each written by hand. Every log has the same timestamp, the case in
 * which ids are most likely to collide. Which frame is named is judged in
 * `sink.test.ts`, and how large values are cut in `clone.test.ts`.
 */
import { runInThisContext } from "node:vm";
import type { LogRecord } from "@logtape/logtape";
import type { Observation, Verdict } from "@tanstack/oracles";
import { differs, oracleProperty, pass, violation } from "@tanstack/oracles";
import fc from "fast-check";
import type { DevtoolsSink } from "./sink";
import { createDevtoolsSink } from "./sink";
import { createLogStore } from "./store";
import type { DevtoolsLogRecord, LogLevel } from "./types";
import { LOG_LEVELS } from "./types";

// ---------------------------------------------------------------------------
// Histories: the options of two sinks, then steps
// ---------------------------------------------------------------------------

/** Each category with its key, written by hand. */
const CATEGORIES: Record<string, { key: string; path: string[] }> = {
  nested: { key: "app.auth", path: ["app", "auth"] },
  root: { key: "", path: [] },
  single: { key: "app", path: ["app"] },
};

/** Each message with the text it reads as, written by hand. `state` is changed after the log. */
const MESSAGES: Record<
  string,
  { parts: (state: { count: number }) => unknown[]; search: string; text: string }
> = {
  nothing: {
    parts: () => ["Value ", null, " and ", undefined, ""],
    search: "value null and undefined",
    text: "Value null and undefined",
  },
  number: { parts: () => ["Took ", 42, "ms"], search: "took 42ms", text: "Took 42ms" },
  object: {
    parts: (state) => ["State ", state, ""],
    search: 'state {"count":1}',
    text: 'State {"count":1}',
  },
  plain: { parts: () => ["Saved"], search: "saved", text: "Saved" },
};

type Kind = "close" | "dispose" | "keep" | "log" | "open" | "stop";
type Which = 0 | 1;

interface Step {
  category: string;
  /** `open` and `close` a panel; `stop` sets the limit to 0 and `keep` to 100. */
  kind: Kind;
  level: LogLevel;
  message: string;
  /** The sink of a `log` or `dispose` step. */
  sink: Which;
}

interface Options {
  /** `captureStackTrace`; null leaves the option out. */
  capture: boolean | null;
  force: boolean;
}

interface History {
  production: boolean;
  sinks: [Options, Options];
  steps: Step[];
}

const optionsArbitrary: fc.Arbitrary<Options> = fc.record({
  capture: fc.constantFrom(null, true, false),
  force: fc.boolean(),
});

const stepArbitrary: fc.Arbitrary<Step> = fc.record({
  category: fc.constantFrom(...Object.keys(CATEGORIES)),
  kind: fc.oneof(
    { arbitrary: fc.constant<Kind>("log"), weight: 8 },
    { arbitrary: fc.constant<Kind>("open"), weight: 2 },
    { arbitrary: fc.constant<Kind>("close"), weight: 1 },
    { arbitrary: fc.constant<Kind>("stop"), weight: 1 },
    { arbitrary: fc.constant<Kind>("keep"), weight: 2 },
    { arbitrary: fc.constant<Kind>("dispose"), weight: 1 }
  ),
  level: fc.constantFrom(...LOG_LEVELS),
  message: fc.constantFrom(...Object.keys(MESSAGES)),
  sink: fc.constantFrom<Which>(0, 1),
});

const MAX_STEPS = 20;
/** More than a history can log, so nothing is evicted. */
const ROOMY = 100;
const TIMESTAMP = 1_700_000_000_000;

const historyArbitrary: fc.Arbitrary<History> = fc.record({
  production: fc.boolean(),
  sinks: fc.tuple(optionsArbitrary, optionsArbitrary),
  steps: fc.array(stepArbitrary, { maxLength: MAX_STEPS, minLength: 1 }),
});

// ---------------------------------------------------------------------------
// The model: what the store owes, from the plan alone
// ---------------------------------------------------------------------------

const DISPOSED = "a log to a disposed sink";
const STOPPED = "a log under a limit of 0";
const MUTATED = "the app changes a logged value afterwards";
const BOTH = "two sinks write to one store";
const WATCHED = "a log while a panel is open";
const UNWATCHED = "a log while no panel is open";
const FORCED = "a log that captures its caller in production or with no panel open";
const FORCED_OFF = "forceStackTrace without captureStackTrace";

interface Held {
  category: string[];
  key: string;
  level: LogLevel;
  properties: unknown;
  search: string;
  text: string;
  timestamp: number;
}

interface Expectation {
  callers: boolean[];
  held: Held[];
  states: string[];
}

const model = (plan: History): Expectation => {
  const states = new Set<string>();
  const disposed = [false, false];
  const wrote = [false, false];
  let held: Held[] = [];
  let callers: boolean[] = [];
  let open = false;
  let keeps = true;

  for (const step of plan.steps) {
    if (step.kind === "open" || step.kind === "close") {
      open = step.kind === "open";
    } else if (step.kind === "keep") {
      keeps = true;
    } else if (step.kind === "stop") {
      keeps = false;
      held = [];
      callers = [];
    } else if (step.kind === "dispose") {
      disposed[step.sink] = true;
    } else if (disposed[step.sink]) {
      states.add(DISPOSED);
    } else if (keeps) {
      const { capture, force } = plan.sinks[step.sink];
      const asked = capture !== false;
      const usual = open && !plan.production;
      states.add(open ? WATCHED : UNWATCHED);
      if (asked && force && !usual) {
        states.add(FORCED);
      }
      if (!asked && force) {
        states.add(FORCED_OFF);
      }
      if (step.message === "object") {
        states.add(MUTATED);
      }
      wrote[step.sink] = true;
      if (wrote.every(Boolean)) {
        states.add(BOTH);
      }
      const message = MESSAGES[step.message];
      const category = CATEGORIES[step.category];
      held.push({
        category: category.path,
        key: category.key,
        level: step.level,
        properties: { nested: { count: 1 } },
        search: message.search,
        text: message.text,
        timestamp: TIMESTAMP,
      });
      callers.push(asked && (force || usual));
    } else {
      states.add(STOPPED);
    }
  }

  return { callers, held, states: [...states] };
};

const reached = (_plan: History, _trace: readonly Observation[], expected: Expectation): string[] =>
  expected.states;

// ---------------------------------------------------------------------------
// The driver: the same steps on two sinks that share a store
// ---------------------------------------------------------------------------

/** Logs from a file outside this package, as an app does. */
const logFromApp = runInThisContext("(sink, record) => sink(record)", {
  filename: "/app/src/cart.ts",
}) as (sink: DevtoolsSink, record: LogRecord) => void;

const createSink = (
  { capture, force }: Options,
  production: boolean,
  store: ReturnType<typeof createLogStore>
): DevtoolsSink => {
  const before = process.env.NODE_ENV;
  process.env.NODE_ENV = production ? "production" : "test";
  try {
    return createDevtoolsSink({
      forceStackTrace: force,
      store,
      ...(capture === null ? {} : { captureStackTrace: capture }),
    });
  } finally {
    process.env.NODE_ENV = before;
  }
};

const heldOf = (record: DevtoolsLogRecord): Held => ({
  category: record.category,
  key: record.categoryKey ?? "(none)",
  level: record.level,
  properties: record.properties,
  search: record.messageSearchText ?? "(none)",
  text: record.messageText,
  timestamp: record.timestamp,
});

const driver = (
  plan: History,
  observe: (checkpoint: string, value: unknown) => void
): Promise<void> => {
  const store = createLogStore({ maxRecords: ROOMY });
  const sinks = plan.sinks.map((options) => createSink(options, plan.production, store));
  let close: (() => void) | undefined;

  const log = (step: Step): void => {
    const state = { count: 1 };
    const nested = { count: 1 };
    const category = [...CATEGORIES[step.category].path];
    logFromApp(sinks[step.sink], {
      category,
      level: step.level,
      message: MESSAGES[step.message].parts(state),
      properties: { nested },
      rawMessage: step.message,
      timestamp: TIMESTAMP,
    });
    // The app goes on, and changes what it logged.
    state.count = 2;
    nested.count = 2;
    category.push("changed");
  };

  try {
    for (const step of plan.steps) {
      if (step.kind === "log") {
        log(step);
      } else if (step.kind === "open") {
        close ??= store.subscribe(() => undefined);
      } else if (step.kind === "close") {
        close?.();
        close = undefined;
      } else if (step.kind === "dispose") {
        sinks[step.sink][Symbol.dispose]();
      } else {
        store.setMaxSize(step.kind === "stop" ? 0 : ROOMY);
      }
    }
    const records = store.getSnapshot();
    observe("held", records.map(heldOf));
    observe("ids", new Set(records.map((record) => record.id)).size);
    observe(
      "callers",
      records.map((record) => record.caller !== undefined)
    );
  } catch (error) {
    observe("threw", String(error));
  } finally {
    close?.();
  }
  return Promise.resolve();
};

// ---------------------------------------------------------------------------
// The checks
// ---------------------------------------------------------------------------

const COPIES = "a copy of every log";
const IDS = "an id for each record";
const CALLERS = "a caller when it was asked for";

const valueAt = (trace: readonly Observation[], checkpoint: string): unknown =>
  trace.find((observation) => observation.checkpoint === checkpoint)?.value;

const check =
  (law: string, checkpoint: string, owed: (expected: Expectation) => unknown, message: string) =>
  (_plan: History, trace: readonly Observation[], expected: Expectation): Verdict => {
    const error = valueAt(trace, "threw");
    if (error !== undefined) {
      return violation("threw", `a log call threw: ${String(error)}`, law);
    }
    return differs(checkpoint, law, valueAt(trace, checkpoint), owed(expected), message) ?? pass;
  };

// ---------------------------------------------------------------------------
// Constructed histories
// ---------------------------------------------------------------------------

const stepOf = (kind: Kind, rest: Partial<Step> = {}): Step => ({
  category: "nested",
  kind,
  level: "info",
  message: "plain",
  sink: 0,
  ...rest,
});

const usual: Options = { capture: null, force: false };

/** The known steps, then generated ones that leave what they show in place. */
const known = (
  steps: Step[],
  sinks: [Options, Options] = [usual, usual],
  production = false
): ((generated: History) => History) => {
  const isLog = ({ kind }: Step) => kind === "log";
  return (generated) => ({
    production,
    sinks,
    steps: [...steps, ...generated.steps.filter(isLog).slice(0, MAX_STEPS - steps.length)],
  });
};

const CHANGED = "a logged object that changes afterwards";
const TWO_SINKS = "one log to each of two sinks";
const PANEL = "a log before a panel opens and one after";

const histories = {
  arbitrary: historyArbitrary,
  constructed: [
    { build: known([stepOf("log", { message: "object" })]), enters: [MUTATED], name: CHANGED },
    {
      build: known([stepOf("log"), stepOf("log", { sink: 1 })]),
      enters: [BOTH],
      name: TWO_SINKS,
    },
    {
      build: known([stepOf("log"), stepOf("open"), stepOf("log")]),
      enters: [UNWATCHED, WATCHED],
      name: PANEL,
    },
    {
      build: known([stepOf("log"), stepOf("dispose"), stepOf("log")]),
      enters: [DISPOSED],
      name: "a log after the sink is disposed",
    },
    {
      build: known([stepOf("stop"), stepOf("log"), stepOf("keep"), stepOf("log")]),
      enters: [STOPPED],
      name: "a log under a limit of 0, then one under a limit of 100",
    },
    {
      build: known([stepOf("log")], [{ capture: true, force: true }, usual], true),
      enters: [FORCED],
      name: "a forced capture in production with no panel open",
    },
    {
      build: known([stepOf("open"), stepOf("log")], [{ capture: false, force: true }, usual]),
      enters: [FORCED_OFF],
      name: "a forced capture that is switched off",
    },
  ],
  fixed: [],
  fixedSeeds: [20_261_221],
  runs: 100,
  states: [DISPOSED, STOPPED, MUTATED, BOTH, WATCHED, UNWATCHED, FORCED, FORCED_OFF],
};

/** Changes one observation of a trace, or returns undefined when it is absent. */
const rewrite = (
  trace: readonly Observation[],
  checkpoint: string,
  change: (value: unknown) => unknown
): Observation[] | undefined =>
  trace.some((observation) => observation.checkpoint === checkpoint)
    ? trace.map((observation) =>
        observation.checkpoint === checkpoint
          ? { checkpoint, value: change(observation.value) }
          : observation
      )
    : undefined;

const firstOf = (value: unknown, change: object): unknown => {
  const [first, ...rest] = value as object[];
  return [{ ...first, ...change }, ...rest];
};

// ---------------------------------------------------------------------------
// The laws
// ---------------------------------------------------------------------------

oracleProperty<History, Expectation>({
  calibrations: [
    {
      corrupt: (trace) =>
        rewrite(trace, "held", (value) => firstOf(value, { text: 'State {"count":2}' })),
      history: { constructed: CHANGED },
      law: COPIES,
      name: "a message that follows the app's object",
    },
    {
      corrupt: (trace) => rewrite(trace, "held", (value) => (value as unknown[]).slice(1)),
      history: { constructed: TWO_SINKS },
      law: COPIES,
      name: "a log that is missing",
    },
    {
      corrupt: (trace) => rewrite(trace, "held", (value) => firstOf(value, { level: "debug" })),
      history: { constructed: TWO_SINKS },
      law: COPIES,
      name: "a log held under another level",
    },
  ],
  check: check(
    COPIES,
    "held",
    (expected) => expected.held,
    "the store does not hold the logs as they were written"
  ),
  driver,
  histories,
  id: "sink-a-copy-of-every-log",
  law: {
    authority:
      'DevtoolsLogRecord JSDoc: message values and properties are "copied at log time, within size limits"; messageText is "Message parts rendered into a single searchable string"; categoryKey is the "Precomputed `category.join(".")`". DevtoolsSink JSDoc: "a disposed sink stops writing to its store". LogStore.getMaxRecords JSDoc: "`0` means the store discards everything".',
    limits:
      "Messages, categories and their texts come from fixed vocabularies written by hand. Every log carries one nested property. The store has room for every log, so eviction is not driven. Values over the size limits are not driven.",
    statement:
      "For every sequence of logs to two sinks that share a store, the store holds each log that reached a sink not yet disposed while the store kept records, in order, with the level, category, message, properties and time it was logged with, whatever the app does to those values afterwards.",
  },
  model,
  owns: ["src/sink.ts"],
  reached,
});

oracleProperty<History, Expectation>({
  calibrations: [
    {
      corrupt: (trace) => rewrite(trace, "ids", (value) => (value as number) - 1),
      history: { constructed: TWO_SINKS },
      law: IDS,
      name: "two sinks that give the same id",
    },
  ],
  check: check(
    IDS,
    "ids",
    (expected) => expected.held.length,
    "two records in the store have the same id"
  ),
  driver,
  histories,
  id: "sink-an-id-for-each-record",
  law: {
    authority:
      'DevtoolsLogRecord JSDoc: id is a "Unique identifier, stable for the lifetime of the record." README, Troubleshooting: "Each sink generates ids with its own random discriminator, so two sinks sharing a store cannot collide even on identical timestamps."',
    limits:
      "Every log has the same timestamp. Two sinks. Ids are compared among the records the store holds at the end.",
    statement: "No two records a store holds have the same id, whichever sink wrote them.",
  },
  model,
  owns: ["src/sink.ts"],
  reached,
});

oracleProperty<History, Expectation>({
  calibrations: [
    {
      corrupt: (trace) =>
        rewrite(trace, "callers", (value) => (value as boolean[]).map(() => true)),
      history: { constructed: PANEL },
      law: CALLERS,
      name: "a stack taken while no panel is open",
    },
    {
      corrupt: (trace) =>
        rewrite(trace, "callers", (value) => (value as boolean[]).map(() => false)),
      history: { constructed: PANEL },
      law: CALLERS,
      name: "no stack taken while a panel is open",
    },
  ],
  check: check(
    CALLERS,
    "callers",
    (expected) => expected.callers,
    "a record names its caller when it should not, or does not when it should"
  ),
  driver,
  histories,
  id: "sink-a-caller-when-it-was-asked-for",
  law: {
    authority:
      'DevtoolsSinkOptions JSDoc: captureStackTrace defaults to true, is "Automatically disabled in production builds" and "Also skipped while no devtools panel is mounted (the store has no subscribers), unless `forceStackTrace` is `true`"; forceStackTrace is to "Force stack trace capture even in production builds and while the panel is closed. Only has an effect when `captureStackTrace` is `true`."',
    limits:
      "Whether a record names a caller is judged, not which frame it names. The environment is read when a sink is created, and does not change afterwards.",
    statement:
      "A record names its caller exactly when captureStackTrace is not false, and either forceStackTrace is true, or a panel is open at the time of the log and the build is not a production one.",
  },
  model,
  owns: ["src/sink.ts"],
  reached,
});
