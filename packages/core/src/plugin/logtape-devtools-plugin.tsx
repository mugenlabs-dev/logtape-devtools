import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { LogStore } from "../store";
import type { DevtoolsLogRecord, LogLevel } from "../types";
import { LogList } from "./components/log-list";
import { Toolbar } from "./components/toolbar";
import { PanelLeftCloseIcon, PanelLeftOpenIcon, PauseIcon, PlayIcon, Trash2Icon } from "./icons";
import { ensurePluginStyles } from "./plugin-styles";
import { theme } from "./theme";

interface Props {
  store: LogStore;
}

const rootStyle = {
  background: theme.colors.background,
  color: theme.colors.textPrimary,
  display: "flex",
  flexDirection: "row",
  fontFamily: theme.fontFamily.sans,
  height: "100%",
  overflow: "hidden",
  position: "relative",
} as const;

/** Read by screen readers only. */
const visuallyHiddenStyle = {
  clipPath: "inset(50%)",
  height: "1px",
  overflow: "hidden",
  position: "absolute",
  whiteSpace: "nowrap",
  width: "1px",
} as const;

/** The smallest a pointer target may be (WCAG 2.2, 2.5.8). */
const MIN_TARGET = "24px";

const sidebarStyle = {
  flexShrink: 0,
  overflow: "hidden",
  transition: "width 0.2s ease, opacity 0.15s ease",
} as const;

const mainStyle = {
  display: "flex",
  flex: 1,
  flexDirection: "column",
  overflow: "hidden",
} as const;

const topBarStyle = {
  alignItems: "center",
  borderBottom: `1px solid ${theme.colors.border}`,
  display: "flex",
  flexShrink: 0,
  gap: theme.spacing.lg,
  padding: `${theme.spacing.sm} ${theme.spacing.lg}`,
} as const;

const sidebarToggleStyle = {
  background: "none",
  border: "none",
  color: theme.colors.textMuted,
  cursor: "pointer",
  fontFamily: theme.fontFamily.sans,
  fontSize: theme.fontSize.md,
  minHeight: MIN_TARGET,
  padding: `${theme.spacing.xs} ${theme.spacing.sm}`,
  transition: "color 0.1s",
} as const;

const iconLabelStyle = { alignItems: "center", display: "inline-flex", gap: "6px" } as const;

const countStyle = {
  color: theme.colors.textMuted,
  fontFamily: theme.fontFamily.mono,
  fontSize: theme.fontSize.sm,
} as const;

const compactButtonStyle = {
  background: theme.colors.surfaceHover,
  border: `1px solid ${theme.colors.border}`,
  borderRadius: theme.radius.sm,
  color: theme.colors.textPrimary,
  cursor: "pointer",
  fontFamily: theme.fontFamily.sans,
  fontSize: theme.fontSize.sm,
  minHeight: MIN_TARGET,
  minWidth: MIN_TARGET,
  padding: `${theme.spacing.xs} ${theme.spacing.sm}`,
  transition: "border-color 0.1s",
} as const;

// The store is process-wide, so on a server it holds every request's logs.
// Render the panel empty there; the client fills it in after hydration.
const serverSnapshot: DevtoolsLogRecord[] = [];
const getServerSnapshot = () => serverSnapshot;

function categoryKeyOf(record: DevtoolsLogRecord): string {
  return record.categoryKey ?? record.category.join(".");
}

const describeMatches = (shown: number, total: number, filtering: boolean): string => {
  if (!filtering) {
    return `Showing all ${total} logs`;
  }
  return `${shown} of ${total} logs match`;
};

export const LogTapeDevtoolsPlugin = ({ store }: Props) => {
  const [paused, setPaused] = useState(false);
  const [pausedRecords, setPausedRecords] = useState<DevtoolsLogRecord[]>([]);
  const [levelFilter, setLevelFilter] = useState<Set<LogLevel>>(new Set());
  const [categoryFilter, setCategoryFilter] = useState<string[]>([]);
  const [searchText, setSearchText] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const sidebarRef = useRef<HTMLDivElement>(null);

  useEffect(ensurePluginStyles, []);

  // A collapsed sidebar is 0px wide but its controls are still in the DOM, so
  // keep them out of the Tab order and the accessibility tree. Set through the
  // DOM property because React 18 does not know the `inert` attribute.
  useEffect(() => {
    if (sidebarRef.current) {
      sidebarRef.current.inert = !sidebarOpen;
    }
  }, [sidebarOpen]);

  // While paused, subscribe a listener that ignores changes, so coalesced store
  // flushes do not re-render the panel/toolbar/virtualizer. It still counts as a
  // listener, so the sink keeps capturing callers for logs that arrive during
  // the pause. The store keeps listeners in a Set, so each subscription gets its
  // own function. Resuming recreates the subscribe callback and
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
    setExpandedId(null);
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

  const filteredRecords = useMemo(() => {
    const term = searchText ? searchText.toLowerCase() : "";
    return records.filter((r) => {
      if (levelFilter.size > 0 && !levelFilter.has(r.level)) {
        return false;
      }
      const categoryKey = categoryKeyOf(r);
      if (categoryFilter.length > 0 && !categoryFilter.includes(categoryKey)) {
        return false;
      }
      if (term) {
        const messageHaystack = r.messageSearchText ?? r.messageText.toLowerCase();
        if (!(messageHaystack.includes(term) || categoryKey.toLowerCase().includes(term))) {
          return false;
        }
      }
      return true;
    });
  }, [records, levelFilter, categoryFilter, searchText]);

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
    <div data-lt-root="" data-testid="logtape-devtools-panel" style={rootStyle}>
      <span role="status" style={visuallyHiddenStyle}>
        {matches.text}
      </span>
      <div
        data-testid="logtape-sidebar"
        ref={sidebarRef}
        style={{
          ...sidebarStyle,
          borderRight: sidebarOpen ? `1px solid ${theme.colors.border}` : "none",
          opacity: sidebarOpen ? 1 : 0,
          width: sidebarOpen ? "200px" : "0px",
        }}
      >
        <Toolbar
          categories={uniqueCategories}
          categoryFilter={categoryFilter}
          filteredCount={filteredRecords.length}
          levelFilter={levelFilter}
          onCategoryFilterChange={setCategoryFilter}
          onClear={handleClear}
          onLevelFilterChange={setLevelFilter}
          onPause={handlePause}
          onResume={handleResume}
          onSearchTextChange={setSearchText}
          paused={paused}
          totalCount={records.length}
        />
      </div>

      <div style={mainStyle}>
        {/* Sidebar toggle bar */}
        <div style={topBarStyle}>
          <button
            aria-expanded={sidebarOpen}
            data-lt-clear-btn=""
            data-lt-interactive=""
            onClick={() => setSidebarOpen((v) => !v)}
            style={sidebarToggleStyle}
            title={sidebarOpen ? "Collapse sidebar" : "Expand sidebar"}
            type="button"
          >
            <span style={iconLabelStyle}>
              {sidebarOpen ? <PanelLeftCloseIcon size={14} /> : <PanelLeftOpenIcon size={14} />}
              {sidebarOpen ? "Hide controls" : "Show controls"}
            </span>
          </button>

          {!sidebarOpen && (
            <>
              <span style={countStyle}>
                {filteredRecords.length === records.length
                  ? `${records.length} logs`
                  : `${filteredRecords.length} / ${records.length} logs`}
              </span>
              <button
                aria-label={paused ? "Resume" : "Pause"}
                data-lt-button=""
                data-lt-interactive=""
                onClick={paused ? handleResume : handlePause}
                style={{
                  ...compactButtonStyle,
                  background: paused
                    ? theme.colors.levels.warning.badge
                    : compactButtonStyle.background,
                  color: paused ? theme.colors.levels.warning.text : compactButtonStyle.color,
                }}
                title={paused ? "Resume" : "Pause"}
                type="button"
              >
                {paused ? <PlayIcon size={12} /> : <PauseIcon size={12} />}
              </button>
              <button
                aria-label="Clear"
                data-lt-button=""
                data-lt-interactive=""
                onClick={handleClear}
                style={compactButtonStyle}
                title="Clear"
                type="button"
              >
                <Trash2Icon size={12} />
              </button>
            </>
          )}
        </div>
        <LogList
          autoScroll={!paused}
          expandedId={expandedId}
          filtered={records.length > 0}
          onToggle={setExpandedId}
          records={filteredRecords}
        />
      </div>
    </div>
  );
};
