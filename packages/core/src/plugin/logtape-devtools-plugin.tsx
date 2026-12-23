import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import type { LogStore } from "../store";
import type { DevtoolsLogRecord, LogLevel } from "../types";
import { LogDetail } from "./components/log-detail";
import { LogList } from "./components/log-list";
import { Toolbar } from "./components/toolbar";
import { categoryKeyOf, filterRecords } from "./filter-records";
import { ChevronDownIcon } from "./icons";
import { ensurePluginStyles } from "./plugin-styles";
import type { ThemeName } from "./theme";
import { sectionBarStyle, theme, themeVariables, visuallyHiddenStyle } from "./theme";
import { useIsNarrow } from "./use-is-narrow";

interface Props {
  store: LogStore;
  /**
   * The palette the panel is drawn in. `createLogTapeDevtoolsPlugin` passes the
   * theme of TanStack Devtools. Default: "dark"
   */
  theme?: ThemeName;
}

const rootStyle = {
  background: theme.colors.background,
  color: theme.colors.textPrimary,
  display: "flex",
  fontFamily: theme.fontFamily.sans,
  fontSize: theme.fontSize.base,
  height: "100%",
  overflow: "hidden",
  position: "relative",
} as const;

const mainStyle = {
  display: "flex",
  flex: 1,
  flexDirection: "column",
  minWidth: 0,
  overflow: "hidden",
} as const;

// Beside the list in a wide panel, in place of it in a narrow one.
const detailStyle = {
  borderLeft: `1px solid ${theme.colors.border}`,
  display: "flex",
  flexDirection: "column",
  flexShrink: 0,
  minHeight: 0,
  width: "min(460px, 45%)",
} as const;

const backStyle = {
  ...sectionBarStyle,
  border: "none",
  borderBottom: `1px solid ${theme.colors.border}`,
  cursor: "pointer",
  fontFamily: theme.fontFamily.sans,
  textAlign: "left",
  width: "100%",
} as const;

const emptyLevelCounts = (): Record<LogLevel, number> => ({
  debug: 0,
  error: 0,
  fatal: 0,
  info: 0,
  trace: 0,
  warning: 0,
});

// The store is process-wide, so on a server it holds every request's logs.
// Render the panel empty there; the client fills it in after hydration.
const serverSnapshot: DevtoolsLogRecord[] = [];
const getServerSnapshot = () => serverSnapshot;

const describeMatches = (shown: number, total: number, filtering: boolean): string => {
  if (!filtering) {
    return `Showing all ${total} logs`;
  }
  return `${shown} of ${total} logs match`;
};

export const LogTapeDevtoolsPlugin = ({ store, theme: themeName = "dark" }: Props) => {
  const palette: ThemeName = themeName === "light" ? "light" : "dark";
  const [paused, setPaused] = useState(false);
  const [pausedRecords, setPausedRecords] = useState<DevtoolsLogRecord[]>([]);
  const [levelFilter, setLevelFilter] = useState<Set<LogLevel>>(new Set());
  const [categoryFilter, setCategoryFilter] = useState<string[]>([]);
  const [searchText, setSearchText] = useState("");
  // The record itself, not its id: the pane keeps it until it is closed, also
  // once a filter hides its row or the store has evicted it.
  const [openRecord, setOpenRecord] = useState<DevtoolsLogRecord | null>(null);
  const detailId = useId();
  const listRef = useRef<HTMLDivElement>(null);
  // In a narrow panel the list and the detail take turns.
  const { isNarrow, ref: rootRef } = useIsNarrow<HTMLDivElement>();

  useEffect(ensurePluginStyles, []);

  // While paused, subscribe a listener that ignores changes, so coalesced store
  // flushes do not re-render the panel/toolbar/virtualizer. It still counts as a
  // listener, so the sink keeps capturing callers for logs that arrive during
  // the pause. A custom store may keep listeners in a Set, so each subscription
  // gets its own function. Resuming recreates the subscribe callback and
  // useSyncExternalStore re-reads the live snapshot.
  const subscribe = useCallback(
    (onStoreChange: () => void) => store.subscribe(paused ? () => undefined : onStoreChange),
    [store, paused]
  );

  const allRecords = useSyncExternalStore(subscribe, store.getSnapshot, getServerSnapshot);

  const handlePause = useCallback(() => {
    setPausedRecords(store.getSnapshot());
    setPaused(true);
  }, [store]);

  const handleResume = useCallback(() => {
    setPaused(false);
    setPausedRecords([]);
  }, []);

  const handleClear = useCallback(() => {
    store.clear();
    setPausedRecords([]);
    setOpenRecord(null);
  }, [store]);

  const records = paused ? pausedRecords : allRecords;

  // Selected categories stay in the list even when no record has them (after
  // Clear, or once evicted), so their chips stay visible and removable.
  const uniqueCategories = useMemo(() => {
    const seen = new Set<string>(categoryFilter);
    for (const r of records) {
      seen.add(categoryKeyOf(r));
    }
    return Array.from(seen).sort();
  }, [records, categoryFilter]);

  const filteredRecords = useMemo(
    () =>
      filterRecords(records, {
        categories: categoryFilter,
        levels: levelFilter,
        search: searchText,
      }),
    [records, levelFilter, categoryFilter, searchText]
  );

  // How many logs each level has, whatever is filtered out: the level filters show them.
  const levelCounts = useMemo(() => {
    const counts = emptyLevelCounts();
    for (const r of records) {
      if (r.level in counts) {
        counts[r.level] += 1;
      }
    }
    return counts;
  }, [records]);

  const handleToggle = useCallback(
    (id: string | null) => setOpenRecord(filteredRecords.find((r) => r.id === id) ?? null),
    [filteredRecords]
  );

  // Closing the pane takes its close button off the page. Focus goes back to
  // the row that opened it, or it would fall back to the document.
  const hasRows = filteredRecords.length > 0;
  const rowToFocus = useRef<string | null>(null);
  const handleDetailClose = useCallback(() => {
    rowToFocus.current = openRecord?.id ?? null;
    setOpenRecord(null);
  }, [openRecord]);
  const focusRow = useCallback(
    (list: HTMLElement, id: string) => {
      const rows = [...list.querySelectorAll<HTMLElement>("[data-lt-row]")];
      const row = rows.find((element) => element.dataset.ltRecord === id);
      if (row) {
        rowToFocus.current = null;
        row.focus();
        return;
      }
      // The row is gone: filtered out, evicted or scrolled away. Take one that is
      // there, without moving the list, or the search field when there is none.
      const fallback = hasRows
        ? rows[0]
        : list.querySelector<HTMLElement>("[data-lt-search] input");
      if (fallback) {
        rowToFocus.current = null;
        fallback.focus({ preventScroll: true });
      }
    },
    [hasRows]
  );
  useEffect(() => {
    const list = listRef.current;
    const id = rowToFocus.current;
    if (id === null || list === null) {
      return;
    }
    focusRow(list, id);
    if (rowToFocus.current === null) {
      return;
    }
    // In a narrow panel the list was hidden, and draws its rows a moment after
    // it is back, without a render of the panel. Wait for them, unless the user
    // moves the focus first.
    const page = list.ownerDocument;
    const observer = new MutationObserver(() => {
      if (rowToFocus.current !== null) {
        focusRow(list, rowToFocus.current);
      }
    });
    const forget = () => {
      rowToFocus.current = null;
    };
    observer.observe(list, { childList: true, subtree: true });
    page.addEventListener("focusin", forget);
    return () => {
      observer.disconnect();
      page.removeEventListener("focusin", forget);
    };
  });

  const isDetailShown = openRecord !== null;
  const isListShown = !(isNarrow && isDetailShown);

  const filtering = levelFilter.size > 0 || categoryFilter.length > 0 || searchText !== "";

  // Say how many logs a filter leaves when the filter changes, not on every
  // new log: a busy logger would never let a screen reader finish.
  const filterKey = JSON.stringify([[...levelFilter].sort(), categoryFilter, searchText]);
  const [matches, setMatches] = useState({ filterKey, text: "" });
  if (matches.filterKey !== filterKey) {
    setMatches({
      filterKey,
      text: describeMatches(filteredRecords.length, records.length, filtering),
    });
  }

  return (
    <div
      data-lt-root=""
      data-lt-theme={palette}
      data-testid="logtape-devtools-panel"
      ref={rootRef}
      style={{
        ...themeVariables(palette),
        ...rootStyle,
        // Draws the native parts of the panel (a scrollbar, a field's caret) to match.
        colorScheme: palette,
        flexDirection: isNarrow ? "column" : "row",
      }}
    >
      <span role="status" style={visuallyHiddenStyle}>
        {matches.text}
      </span>

      {/* Hidden, not removed, while the detail has its turn: the search field keeps what was typed. */}
      <div ref={listRef} style={isListShown ? mainStyle : { ...mainStyle, display: "none" }}>
        <Toolbar
          categories={uniqueCategories}
          categoryFilter={categoryFilter}
          filteredCount={filteredRecords.length}
          levelCounts={levelCounts}
          levelFilter={levelFilter}
          onCategoryFilterChange={setCategoryFilter}
          onClear={handleClear}
          onLevelFilterChange={setLevelFilter}
          onPause={handlePause}
          onResume={handleResume}
          onSearchTextChange={setSearchText}
          paused={paused}
          themeName={palette}
          totalCount={records.length}
        />
        <LogList
          autoScroll={!paused}
          detailId={detailId}
          expandedId={openRecord?.id ?? null}
          filtered={records.length > 0}
          onToggle={handleToggle}
          records={filteredRecords}
        />
      </div>

      {isListShown ? null : (
        <button
          data-lt-interactive=""
          data-testid="back-to-list"
          onClick={handleDetailClose}
          style={backStyle}
          type="button"
        >
          <span style={{ display: "inline-flex", transform: "rotate(90deg)" }}>
            <ChevronDownIcon color={theme.colors.textSecondary} size={12} />
          </span>
          Logs
        </button>
      )}

      {openRecord ? (
        <div
          style={
            isNarrow ? { ...detailStyle, borderLeft: "none", flex: 1, width: "100%" } : detailStyle
          }
        >
          <LogDetail id={detailId} onClose={handleDetailClose} record={openRecord} />
        </div>
      ) : null}
    </div>
  );
};
