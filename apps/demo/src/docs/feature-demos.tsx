import type { ReactNode } from "react";
import { useEffect, useRef, useState } from "react";

// Compact, self-contained mock replicas of the devtools UI — each one loops a
// tiny scripted animation showing exactly one feature. Colors mirror the
// panel's dark palette (packages/core/src/plugin/theme.ts) so the demos read as
// slices of the real panel.
//
// Layout-stability rules: every shell has a fixed content height and a fixed
// two-line caption slot, and any inner block whose content varies between
// phases (filtered lists, expanding payloads) reserves its tallest size — so
// nothing outside or inside the box ever re-flows.

const IN_VIEW_THRESHOLD = 0.3;

/** Looping demos stay on their first frame for users who asked for less motion. */
const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const useInViewRef = () => {
  const ref = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) {
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        // Oldest first: the last one says where the demo is now.
        setInView(entries.at(-1)?.isIntersecting ?? false);
      },
      { threshold: IN_VIEW_THRESHOLD }
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
    };
  }, []);

  return { inView, ref };
};

/** Cycles 0..steps-1 while the demo is on screen; pauses when scrolled away. */
const useDemoPhase = (steps: number, intervalMs: number) => {
  const { inView, ref } = useInViewRef();
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    if (!inView || prefersReducedMotion()) {
      return;
    }
    const id = window.setInterval(() => {
      setPhase((p) => (p + 1) % steps);
    }, intervalMs);
    return () => {
      window.clearInterval(id);
    };
  }, [inView, steps, intervalMs]);

  return { phase, ref };
};

/** Monotonic counter for streaming demos — never wraps, so rows always glide forward. */
const useDemoTick = (intervalMs: number) => {
  const { inView, ref } = useInViewRef();
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!inView || prefersReducedMotion()) {
      return;
    }
    const id = window.setInterval(() => {
      setTick((t) => t + 1);
    }, intervalMs);
    return () => {
      window.clearInterval(id);
    };
  }, [inView, intervalMs]);

  return { ref, tick };
};

const DemoShell = ({ caption, children }: { caption: string; children: ReactNode }) => (
  <div className="lt-card w-full border border-[#292e3d] bg-[#191c24] p-4 font-mono text-[11px] shadow-[0_12px_32px_rgba(0,0,0,0.3)]">
    <div className="flex h-[148px] flex-col justify-center gap-1.5">{children}</div>
    <div className="lt-card-chrome mt-3 border-t border-[#292e3d] pt-2.5">
      <p className="m-0 h-[30px] overflow-clip font-sans text-[11px] leading-[15px] text-[#98a2b3]">
        {caption}
      </p>
    </div>
  </div>
);

type Level = "debug" | "error" | "fatal" | "info" | "trace" | "warning";

// Each level's tone in the panel's dark palette: `cell` is the cell a row
// starts with (fatal is drawn solid), `count` a level's count of logs, and
// `picked` the level's filter once it is picked.
const LEVELS: Record<Level, { abbr: string; cell: string; count: string; picked: string }> = {
  debug: {
    abbr: "DBG",
    cell: "bg-[#054f31] text-[#6ce9a6]",
    count: "bg-[#054f31] text-[#6ce9a6]",
    picked: "border-[#6ce9a6] bg-[#054f31] text-[#6ce9a6]",
  },
  error: {
    abbr: "ERR",
    cell: "bg-[#7f1d1d] text-[#fca5a5]",
    count: "bg-[#7f1d1d] text-[#fca5a5]",
    picked: "border-[#fca5a5] bg-[#7f1d1d] text-[#fca5a5]",
  },
  fatal: {
    abbr: "FTL",
    cell: "bg-[#f87171] text-[#450a0a]",
    count: "bg-[#450a0a] text-[#f87171]",
    picked: "border-[#f87171] bg-[#450a0a] text-[#f87171]",
  },
  info: {
    abbr: "INF",
    cell: "bg-[#194185] text-[#84caff]",
    count: "bg-[#194185] text-[#84caff]",
    picked: "border-[#84caff] bg-[#194185] text-[#84caff]",
  },
  trace: {
    abbr: "TRC",
    cell: "bg-[#3e1c96] text-[#bdb4fe]",
    count: "bg-[#3e1c96] text-[#bdb4fe]",
    picked: "border-[#bdb4fe] bg-[#3e1c96] text-[#bdb4fe]",
  },
  warning: {
    abbr: "WRN",
    cell: "bg-[#7a2e0e] text-[#fec84b]",
    count: "bg-[#7a2e0e] text-[#fec84b]",
    picked: "border-[#fec84b] bg-[#7a2e0e] text-[#fec84b]",
  },
};

interface DemoLog {
  category: string;
  level: Level;
  message: string;
  time: string;
}

/** A row of the panel's list: the level as a cell, then the time, the category and the message. */
const LogRow = ({ log, selected = false }: { log: DemoLog; selected?: boolean }) => (
  <div
    className={`flex h-[24px] items-stretch gap-2 overflow-clip border-b border-[#292e3d] pe-2 transition-colors duration-300 ${selected ? "bg-[#292e3d]" : ""}`}
  >
    <span
      className={`flex w-[30px] shrink-0 items-center justify-center text-[8px] font-bold ${LEVELS[log.level].cell}`}
    >
      {LEVELS[log.level].abbr}
    </span>
    <span className="shrink-0 self-center text-[9px] text-[#98a2b3]">{log.time}</span>
    <span className="shrink-0 self-center text-[10px] text-[#9b8afb]">{log.category}</span>
    <span className="self-center truncate text-[#d0d5dd]">{log.message}</span>
  </div>
);

const LOG_POOL: DemoLog[] = [
  { category: "app·auth", level: "info", message: "User ada logged in", time: "12:04:01" },
  { category: "app·db", level: "debug", message: "Fetched 42 rows from users", time: "12:04:02" },
  { category: "app·ui", level: "trace", message: "Render pass for CheckoutForm", time: "12:04:02" },
  {
    category: "app·api",
    level: "error",
    message: "POST /api/checkout failed (502)",
    time: "12:04:03",
  },
  { category: "lib·ws", level: "debug", message: "Frame received (313 bytes)", time: "12:04:04" },
  {
    category: "app·db",
    level: "warning",
    message: "Slow query on orders: 819ms",
    time: "12:04:05",
  },
  { category: "app·api", level: "info", message: "GET /api/users 200 in 45ms", time: "12:04:06" },
  { category: "app·db", level: "fatal", message: "Connection pool exhausted", time: "12:04:07" },
];

// ---------------------------------------------------------------------------
// Animated stack — rows keep stable keys, so new records glide in from the
// bottom edge, old ones fade out past the top, and everything in between
// slides up smoothly instead of snapping.
// ---------------------------------------------------------------------------

// Rows sit one under the other, as in the panel's list.
const STACK_SLOT = 24;

/** Continuous fake clock so the looping pool never shows repeating timestamps. */
const timeForSeq = (seq: number): string => {
  const totalSeconds = 43_441 + seq; // 12:04:01
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return `12:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
};

const AnimatedLogStack = ({ tick, visible }: { tick: number; visible: number }) => {
  const items: { log: DemoLog; seq: number }[] = [];
  // One extra row above (fading out) and below (waiting to enter) the window.
  for (let seq = Math.max(0, tick - 1); seq <= tick + visible; seq += 1) {
    const base = LOG_POOL[seq % LOG_POOL.length];
    items.push({ log: { ...base, time: timeForSeq(seq) }, seq });
  }

  return (
    <div className="relative overflow-clip" style={{ height: visible * STACK_SLOT }}>
      {items.map(({ log, seq }) => {
        const offset = seq - tick;
        return (
          <div
            className="lt-demo-stack-row absolute inset-x-0 top-0"
            key={seq}
            style={{
              opacity: offset < 0 ? 0 : 1,
              transform: `translateY(${offset * STACK_SLOT}px)`,
            }}
          >
            <LogRow log={log} />
          </div>
        );
      })}
    </div>
  );
};

const STREAM_WINDOW = 5;

// ---------------------------------------------------------------------------
// 1. Live Log Stream — records appear as they happen
// ---------------------------------------------------------------------------

export const LiveStreamDemo = () => {
  const { ref, tick } = useDemoTick(1400);

  return (
    <div ref={ref}>
      <DemoShell caption="Every record streams in the moment it's logged — no console juggling.">
        <AnimatedLogStack tick={tick} visible={STREAM_WINDOW} />
      </DemoShell>
    </div>
  );
};

// ---------------------------------------------------------------------------
// 2. Level Filtering — isolate severities with one click
// ---------------------------------------------------------------------------

const LEVEL_ORDER: Level[] = ["trace", "debug", "info", "warning", "error", "fatal"];

const LEVEL_FILTER_STEPS: { active: Level[]; caption: string }[] = [
  { active: [], caption: "A healthy app is noisy — every severity mixed together." },
  { active: ["error"], caption: "One click on the error level and only failures remain." },
  { active: ["error", "warning"], caption: "Levels combine — add warnings to widen the net." },
  { active: [], caption: "Clear them to get the full stream back." },
];

const LEVEL_FILTER_ROWS = [LOG_POOL[0], LOG_POOL[3], LOG_POOL[5], LOG_POOL[6]];

/** How many of the demo's rows are of a level: the panel counts all its logs, whatever is picked. */
const levelCount = (level: Level): number =>
  LEVEL_FILTER_ROWS.filter((log) => log.level === level).length;

export const LevelFilterDemo = () => {
  const { phase, ref } = useDemoPhase(LEVEL_FILTER_STEPS.length, 2100);
  const step = LEVEL_FILTER_STEPS[phase];

  return (
    <div ref={ref}>
      <DemoShell caption={step.caption}>
        <div className="mb-0.5 flex items-center gap-1">
          {LEVEL_ORDER.map((level) => {
            const picked = step.active.includes(level);
            return (
              <span
                className={`flex items-center gap-1 rounded border py-px ps-1.5 pe-0.5 font-sans text-[9px] font-medium ${
                  picked ? LEVELS[level].picked : "border-[#313749] bg-[#212530] text-[#d0d5dd]"
                }`}
                key={level}
              >
                {LEVELS[level].abbr}
                <span className={`rounded-sm px-1 text-[8px] ${LEVELS[level].count}`}>
                  {levelCount(level)}
                </span>
              </span>
            );
          })}
        </div>
        {/* Fixed-height list so collapsing rows never re-center the toolbar. */}
        <div className="flex h-[96px] flex-col border-t border-[#292e3d]">
          {LEVEL_FILTER_ROWS.map((log) => {
            const visible = step.active.length === 0 || step.active.includes(log.level);
            return (
              <div
                className={`lt-demo-collapse shrink-0 overflow-hidden ${visible ? "max-h-8 opacity-100" : "max-h-0 opacity-0"}`}
                key={`${log.time}-${log.message}`}
              >
                <LogRow log={log} />
              </div>
            );
          })}
        </div>
      </DemoShell>
    </div>
  );
};

// ---------------------------------------------------------------------------
// 3. Category Search — narrow by logger category or message text
// ---------------------------------------------------------------------------

const SEARCH_STEPS: { caption: string; query: string }[] = [
  { caption: "Hundreds of records across every subsystem…", query: "" },
  { caption: "Start typing and the list narrows as you go…", query: "au" },
  { caption: "…down to just the app·auth logger. Search matches message text too.", query: "auth" },
  { caption: "Clear it and the full stream is back.", query: "" },
];

const SEARCH_ROWS = [LOG_POOL[0], LOG_POOL[1], LOG_POOL[3], LOG_POOL[4]];

export const CategorySearchDemo = () => {
  const { phase, ref } = useDemoPhase(SEARCH_STEPS.length, 2100);
  const step = SEARCH_STEPS[phase];

  return (
    <div ref={ref}>
      <DemoShell caption={step.caption}>
        <div className="mb-0.5 flex items-center gap-1.5 rounded border border-[#667085] bg-[#111318] px-2 py-1 font-sans text-[#d0d5dd]">
          <span className="text-[#98a2b3]">⌕</span>
          <span>{step.query}</span>
          <span className="lt-pulse -ms-1 animate-pulse text-[#9b8afb]">▏</span>
          {step.query === "" ? <span className="text-[#98a2b3]">Search logs</span> : null}
        </div>
        {/* Fixed-height list so collapsing rows never re-center the search box. */}
        <div className="flex h-[96px] flex-col border-t border-[#292e3d]">
          {SEARCH_ROWS.map((log) => {
            const visible = step.query === "" || log.category.includes(step.query);
            return (
              <div
                className={`lt-demo-collapse shrink-0 overflow-hidden ${visible ? "max-h-8 opacity-100" : "max-h-0 opacity-0"}`}
                key={`${log.time}-${log.message}`}
              >
                <LogRow log={log} />
              </div>
            );
          })}
        </div>
      </DemoShell>
    </div>
  );
};

// ---------------------------------------------------------------------------
// 4. Structured Inspection — open a record beside the list to see its full payload
// ---------------------------------------------------------------------------

const INSPECT_STEPS = [
  "Logs aren't strings — each record carries structured properties.",
  "Click any entry to open its full payload beside the list.",
];

const INSPECT_ROWS = [LOG_POOL[0], LOG_POOL[3], LOG_POOL[5], LOG_POOL[6], LOG_POOL[1]];
const [, , , INSPECTED] = LOG_POOL;

const JsonKey = ({ children }: { children: string }) => (
  <span className="text-[#d0d5dd]">"{children}"</span>
);
const JsonString = ({ children }: { children: string }) => (
  <span className="text-[#9b8afb]">"{children}"</span>
);
const JsonNumber = ({ children }: { children: number }) => (
  <span className="text-[#fec84b]">{children}</span>
);

export const StructuredInspectionDemo = () => {
  const { phase, ref } = useDemoPhase(INSPECT_STEPS.length, 2600);
  const open = phase === 1;

  return (
    <div ref={ref}>
      <DemoShell caption={INSPECT_STEPS[phase]}>
        {/* Fixed-height panel: the pane slides in over the list's right half, so nothing re-flows. */}
        <div className="relative h-[120px] overflow-clip border-t border-[#292e3d]">
          {INSPECT_ROWS.map((log) => (
            <LogRow
              key={`${log.time}-${log.message}`}
              log={log}
              selected={open && log === INSPECTED}
            />
          ))}
          <div
            aria-hidden={!open}
            className="lt-demo-stack-row absolute inset-y-0 end-0 flex w-[56%] flex-col border-s border-[#292e3d] bg-[#191c24] font-sans"
            style={{ opacity: open ? 1 : 0, transform: open ? "none" : "translateX(100%)" }}
          >
            <div className="bg-[#212530] px-2 py-0.5 text-[9px] font-medium text-[#d0d5dd]">
              Log Details
            </div>
            <div className="flex items-start justify-between gap-2 border-b border-[#292e3d] px-2 py-1">
              <span className="truncate text-[9px] font-semibold text-[#d0d5dd]">
                {INSPECTED.message}
              </span>
              <span className="shrink-0 rounded border border-[#fca5a5] bg-[#7f1d1d] px-1 text-[8px] font-semibold text-[#fca5a5]">
                error
              </span>
            </div>
            <div className="bg-[#212530] px-2 py-0.5 text-[9px] font-medium text-[#d0d5dd]">
              Data
            </div>
            <div className="px-2 py-1 font-mono text-[9px] leading-[13px] text-[#98a2b3]">
              <div>{"{"}</div>
              <div className="ps-2">
                <JsonKey>order</JsonKey>: {"{ "}
                <JsonKey>id</JsonKey>: <JsonString>ord_81</JsonString>
                {" },"}
              </div>
              <div className="ps-2">
                <JsonKey>retry</JsonKey>: {"{ "}
                <JsonKey>attempt</JsonKey>: <JsonNumber>{2}</JsonNumber>
                {" }"}
              </div>
              <div>{"}"}</div>
            </div>
          </div>
        </div>
      </DemoShell>
    </div>
  );
};

// ---------------------------------------------------------------------------
// 5. Pause & Resume — freeze the list while the stream continues
// ---------------------------------------------------------------------------

const PAUSE_STEPS: { buffered: number; caption: string; offset: number; paused: boolean }[] = [
  {
    buffered: 0,
    caption: "At full speed, the record you care about scrolls away…",
    offset: 0,
    paused: false,
  },
  {
    buffered: 2,
    caption: "Hit pause: the list freezes while logging continues.",
    offset: 1,
    paused: true,
  },
  {
    buffered: 5,
    caption: "Inspect calmly — new records are buffered, not lost.",
    offset: 1,
    paused: true,
  },
  {
    buffered: 0,
    caption: "Resume, and everything buffered flows back in.",
    offset: 4,
    paused: false,
  },
];

export const PauseResumeDemo = () => {
  const { phase, ref } = useDemoPhase(PAUSE_STEPS.length, 2100);
  const step = PAUSE_STEPS[phase];
  const rows = Array.from({ length: 3 }, (_, i) => LOG_POOL[(step.offset + i) % LOG_POOL.length]);

  return (
    <div ref={ref}>
      <DemoShell caption={step.caption}>
        <div className="mb-0.5 flex items-center justify-between">
          {/* Paused, the button takes the tone of a warning, as in the panel. */}
          <span
            className={`rounded border px-2 py-0.5 font-sans ${
              step.paused
                ? "border-[#fec84b] bg-[#7a2e0e] text-[#fec84b]"
                : "border-[#313749] bg-[#212530] text-[#d0d5dd]"
            }`}
          >
            {step.paused ? "▶ Resume" : "❚❚ Pause"}
          </span>
          <span
            className={`text-[#fec84b] transition-opacity duration-300 ${step.buffered > 0 ? "opacity-100" : "opacity-0"}`}
          >
            +{step.buffered} buffered
          </span>
        </div>
        <div className="border-t border-[#292e3d]">
          {rows.map((log) => (
            <LogRow key={`${log.time}-${log.message}`} log={log} />
          ))}
        </div>
      </DemoShell>
    </div>
  );
};

// ---------------------------------------------------------------------------
// 6. Bounded Memory — a ring buffer that never grows past its cap
// ---------------------------------------------------------------------------

const MEMORY_CAPTIONS = [
  "The store is a ring buffer with a configurable cap.",
  "New records keep arriving at the bottom…",
  "…and the oldest are evicted from the top, automatically.",
  "Memory stays flat no matter how chatty your app gets.",
];

const MEMORY_WINDOW = 4;
const MEMORY_EVICTED_BASE = 12;

export const BoundedMemoryDemo = () => {
  const { ref, tick } = useDemoTick(1600);

  return (
    <div ref={ref}>
      <DemoShell caption={MEMORY_CAPTIONS[tick % MEMORY_CAPTIONS.length]}>
        <div className="mb-0.5 flex items-center justify-between text-[#98a2b3]">
          <span>
            buffer <span className="text-[#d0d5dd]">25 / 25</span>
          </span>
          <span>
            evicted <span className="text-[#fec84b]">{MEMORY_EVICTED_BASE + tick}</span>
          </span>
        </div>
        <AnimatedLogStack tick={tick} visible={MEMORY_WINDOW} />
      </DemoShell>
    </div>
  );
};
