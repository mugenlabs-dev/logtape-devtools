/*
 * This oracle owns the filters of the panel: which logs the list shows for any
 * pick of levels, categories and search text. It owns `src/plugin/filter-records.ts`.
 *
 * ```ts
 * filterRecords(logs, { categories: [], levels: new Set(), search: "" });
 * // → every log
 * filterRecords(logs, { categories: ["app.db"], levels: new Set(["error"]), search: "" });
 * // → the errors of app.db: a log has to pass each filter
 * filterRecords(logs, { categories: [], levels: new Set(["error", "fatal"]), search: "AUTH" });
 * // → the errors and the fatals that say "auth" in their message or their category
 * ```
 *
 * Why is this hard? Each filter is off when it is empty, picks within one
 * filter widen the list, and filters together narrow it. The search looks in
 * two places, in any case, and in text the sink may have prepared or not.
 *
 * The logs that pass every filter: the list shows the logs whose level is
 * picked, whose category is picked, and whose message or category holds the
 * search text in any case; a filter with nothing picked lets every log pass.
 * The logs keep their order. `LogFilters` JSDoc, and README, Features.
 *
 * The model never searches a string. The vocabularies below say by hand which
 * messages and which categories each search text is in.
 *
 * Limits. Text comes from the vocabularies, which hold upper case, characters
 * with a meaning in a regular expression, and a category that starts with the
 * name of another one. A search of only spaces is not driven.
 */
import type { Observation, Verdict } from "@tanstack/oracles";
import { differs, oracleProperty, pass, violation } from "@tanstack/oracles";
import fc from "fast-check";
import type { DevtoolsLogRecord, LogLevel } from "../types";
import { LOG_LEVELS } from "../types";
import { filterRecords } from "./filter-records";

// ---------------------------------------------------------------------------
// Histories: logs, and what is picked
// ---------------------------------------------------------------------------

const CATEGORIES: Record<string, string[]> = {
  "": [],
  app: ["app"],
  "app.auth": ["app", "auth"],
  "app.DB": ["app", "DB"],
};

const MESSAGES = {
  auth: "Auth token expired",
  cost: "Cost is $5.00 (approx)",
  saved: "Saved",
} as const;

type Message = keyof typeof MESSAGES;

/** Each search text with the messages and the categories it is in, written by hand. */
const SEARCHES: Record<string, { categories: string[]; messages: Message[] }> = {
  "$5.00 (": { categories: [], messages: ["cost"] },
  "5x00": { categories: [], messages: [] },
  "app.": { categories: ["app.auth", "app.DB"], messages: [] },
  AUTH: { categories: ["app.auth"], messages: ["auth"] },
  db: { categories: ["app.DB"], messages: [] },
  saved: { categories: [], messages: ["saved"] },
};

interface Log {
  category: string;
  level: LogLevel;
  message: Message;
  /** Whether the record has the texts the sink prepares for the search. */
  prepared: boolean;
}

interface History {
  categories: string[];
  levels: LogLevel[];
  logs: Log[];
  /** A name from `SEARCHES`, or empty. */
  search: string;
}

const logArbitrary: fc.Arbitrary<Log> = fc.record({
  category: fc.constantFrom(...Object.keys(CATEGORIES)),
  level: fc.constantFrom(...LOG_LEVELS),
  message: fc.constantFrom(...(Object.keys(MESSAGES) as Message[])),
  prepared: fc.boolean(),
});

const MAX_LOGS = 12;

const historyArbitrary: fc.Arbitrary<History> = fc.record({
  categories: fc.subarray(Object.keys(CATEGORIES)),
  levels: fc.subarray(LOG_LEVELS),
  logs: fc.array(logArbitrary, { maxLength: MAX_LOGS }),
  search: fc.constantFrom("", ...Object.keys(SEARCHES)),
});

// ---------------------------------------------------------------------------
// The model: which logs pass, from the plan alone
// ---------------------------------------------------------------------------

const NOTHING_PICKED = "no filter is on";
const BY_LEVEL = "a level filter hides a log";
const BY_CATEGORY = "a category filter hides a log";
const BY_SEARCH = "a search hides a log";
const IN_MESSAGE = "a search finds a message only";
const IN_CATEGORY = "a search finds a category only";
const TOGETHER = "a log passes three filters at once";

interface Expectation {
  shown: number[];
  states: string[];
}

const model = ({ categories, levels, logs, search }: History): Expectation => {
  const states = new Set<string>();
  const shown: number[] = [];
  if (logs.length > 0 && categories.length + levels.length === 0 && search === "") {
    states.add(NOTHING_PICKED);
  }
  for (const [index, log] of logs.entries()) {
    const level = levels.length === 0 || levels.includes(log.level);
    const category = categories.length === 0 || categories.includes(log.category);
    const finds = SEARCHES[search];
    const inMessage = finds?.messages.includes(log.message) ?? false;
    const inCategory = finds?.categories.includes(log.category) ?? false;
    const found = search === "" || inMessage || inCategory;
    if (!level) {
      states.add(BY_LEVEL);
    }
    if (!category) {
      states.add(BY_CATEGORY);
    }
    if (!found) {
      states.add(BY_SEARCH);
    }
    if (inMessage && !inCategory) {
      states.add(IN_MESSAGE);
    }
    if (inCategory && !inMessage) {
      states.add(IN_CATEGORY);
    }
    if (level && category && found) {
      shown.push(index);
      if (levels.length > 0 && categories.length > 0 && search !== "") {
        states.add(TOGETHER);
      }
    }
  }
  return { shown, states: [...states] };
};

const reached = (_plan: History, _trace: readonly Observation[], expected: Expectation): string[] =>
  expected.states;

// ---------------------------------------------------------------------------
// The driver: the same logs and picks through the filters
// ---------------------------------------------------------------------------

const recordOf = (log: Log, index: number): DevtoolsLogRecord => {
  const messageText = MESSAGES[log.message];
  return {
    category: CATEGORIES[log.category],
    id: String(index),
    level: log.level,
    message: [messageText],
    messageText,
    properties: {},
    timestamp: 0,
    ...(log.prepared
      ? { categoryKey: log.category, messageSearchText: messageText.toLowerCase() }
      : {}),
  };
};

const driver = (
  plan: History,
  observe: (checkpoint: string, value: unknown) => void
): Promise<void> => {
  try {
    const shown = filterRecords(plan.logs.map(recordOf), {
      categories: plan.categories,
      levels: new Set(plan.levels),
      search: plan.search,
    });
    observe(
      "shown",
      shown.map((record) => Number(record.id))
    );
  } catch (error) {
    observe("threw", String(error));
  }
  return Promise.resolve();
};

// ---------------------------------------------------------------------------
// The check, and constructed histories
// ---------------------------------------------------------------------------

const PASSES = "the logs that pass every filter";

const valueAt = (trace: readonly Observation[], checkpoint: string): unknown =>
  trace.find((observation) => observation.checkpoint === checkpoint)?.value;

const check = (_plan: History, trace: readonly Observation[], expected: Expectation): Verdict => {
  const error = valueAt(trace, "threw");
  if (error !== undefined) {
    return violation("threw", `filtering threw: ${String(error)}`, PASSES);
  }
  return (
    differs(
      "shown",
      PASSES,
      valueAt(trace, "shown"),
      expected.shown,
      "the list does not show the logs that pass every filter, in their order"
    ) ?? pass
  );
};

const authError: Log = { category: "app.auth", level: "error", message: "saved", prepared: true };
const dbInfo: Log = { category: "app.DB", level: "info", message: "auth", prepared: false };
const plainApp: Log = { category: "app", level: "info", message: "cost", prepared: false };
const known = [authError, dbInfo, plainApp];

/** The known logs first, then generated ones, under the picks given. */
const picking =
  (picks: Partial<Omit<History, "logs">>) =>
  (generated: History): History => ({
    categories: [],
    levels: [],
    search: "",
    ...picks,
    logs: [...known, ...generated.logs.slice(0, MAX_LOGS - known.length)],
  });

const TWO_PLACES = "a search in a message and in a category";
const ALL_FILTERS = "a level, a category and a search";

const shownAs =
  (change: (shown: number[]) => number[]) =>
  (trace: readonly Observation[]): Observation[] | undefined => {
    const shown = valueAt(trace, "shown");
    return Array.isArray(shown) ? [{ checkpoint: "shown", value: change(shown) }] : undefined;
  };

oracleProperty<History, Expectation>({
  calibrations: [
    {
      corrupt: shownAs((shown) => shown.filter((index) => index !== 0)),
      history: { constructed: TWO_PLACES },
      law: PASSES,
      name: "a search that looks in the message only",
    },
    {
      corrupt: shownAs((shown) => [1, ...shown]),
      history: { constructed: ALL_FILTERS },
      law: PASSES,
      name: "a log that passes one filter of three",
    },
    {
      corrupt: shownAs((shown) => [...shown].reverse()),
      history: { constructed: TWO_PLACES },
      law: PASSES,
      name: "the newest log first",
    },
  ],
  check,
  driver,
  histories: {
    arbitrary: historyArbitrary,
    constructed: [
      { build: picking({}), enters: [NOTHING_PICKED], name: "nothing picked" },
      { build: picking({ levels: ["error"] }), enters: [BY_LEVEL], name: "one level" },
      { build: picking({ categories: ["app"] }), enters: [BY_CATEGORY], name: "one category" },
      {
        build: picking({ search: "AUTH" }),
        enters: [BY_SEARCH, IN_CATEGORY, IN_MESSAGE],
        name: TWO_PLACES,
      },
      {
        build: picking({ categories: ["app.auth"], levels: ["error"], search: "saved" }),
        enters: [TOGETHER],
        name: ALL_FILTERS,
      },
    ],
    fixed: [],
    fixedSeeds: [20_261_221],
    runs: 200,
    states: [NOTHING_PICKED, BY_LEVEL, BY_CATEGORY, BY_SEARCH, IN_MESSAGE, IN_CATEGORY, TOGETHER],
  },
  id: "panel-logs-that-pass-every-filter",
  law: {
    authority:
      'LogFilters JSDoc: levels "Empty shows every level", categories "Empty shows every category", search is "Text to find in the message or the category, in any case. Empty matches every log"; filterRecords JSDoc: "The records that pass every filter, in the order they came."',
    limits:
      "Logs, categories and search texts come from fixed vocabularies, with the messages and categories each search text is in written by hand. A search of only spaces, and text whose lower case differs by language, are not driven.",
    statement:
      "For every list of logs and every pick of levels, categories and search text, the logs shown are those whose level is picked or no level is, whose category is picked or none is, and whose message or category holds the search text in any case, in the order they came.",
  },
  model,
  owns: ["src/plugin/filter-records.ts"],
  reached,
});
