import { useVirtualizer } from "@tanstack/react-virtual";
import { useCallback, useEffect, useRef } from "react";
import type { DevtoolsLogRecord } from "../../types";
import { theme } from "../theme";
import { LogRow } from "./log-row";

interface LogListProps {
  autoScroll: boolean;
  /** The id of the detail pane, for the row that opens it to name. */
  detailId: string;
  /** The record the detail pane shows. */
  expandedId: string | null;
  /** True when the store has logs and the filters hide them all. */
  filtered?: boolean;
  onToggle: (id: string | null) => void;
  records: DevtoolsLogRecord[];
}

/** Row height — rows are measured after mount, this is only the seed. */
const ESTIMATED_ROW_HEIGHT = 25;
const OVERSCAN = 10;
/** Distance from the bottom (px) still considered "stuck to the bottom". */
const STICK_THRESHOLD = 40;

const emptyStyle = {
  alignItems: "center",
  color: theme.colors.textSecondary,
  display: "flex",
  flex: 1,
  fontSize: theme.fontSize.lg,
  justifyContent: "center",
} as const;

const containerStyle = {
  flex: 1,
  overflow: "auto",
  overscrollBehavior: "contain",
  scrollbarWidth: "thin",
} as const;

export const LogList = ({
  records,
  detailId,
  expandedId,
  filtered = false,
  onToggle,
  autoScroll,
}: LogListProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const isAtBottomRef = useRef(true);
  /** The row that holds the focus, while one does. */
  const focusedRowRef = useRef<HTMLElement | null>(null);
  /**
   * Set while that focus came from the keyboard: following new logs would move
   * the row the user is on. Keeps where the list was, to pick up from there.
   */
  const holdRef = useRef<{ following: boolean; scrollTop: number } | null>(null);

  const virtualizer = useVirtualizer({
    count: records.length,
    estimateSize: () => ESTIMATED_ROW_HEIGHT,
    // The virtualizer can ask for keys of indices from a previous, longer list
    // (after clear or a narrowing filter), so never assume the index exists.
    getItemKey: (index) => records[index]?.id ?? index,
    getScrollElement: () => containerRef.current,
    overscan: OVERSCAN,
  });

  const recordCount = records.length;
  // Key on the newest record rather than the count: once the ring buffer is
  // full the count stays constant while the contents keep changing.
  const lastRecordId = records[recordCount - 1]?.id;
  useEffect(() => {
    if (lastRecordId === undefined || !(autoScroll && isAtBottomRef.current)) {
      return;
    }
    // New logs wait below until the focus leaves the list.
    if (holdRef.current !== null) {
      return;
    }
    virtualizer.scrollToIndex(recordCount - 1, { align: "end" });
  }, [autoScroll, lastRecordId, recordCount, virtualizer]);

  const releaseHold = useCallback(() => {
    const el = containerRef.current;
    const hold = holdRef.current;
    holdRef.current = null;
    // Catch up, unless the user scrolled away from the newest logs meanwhile.
    if (
      el &&
      hold?.following &&
      autoScroll &&
      recordCount > 0 &&
      el.scrollTop >= hold.scrollTop - STICK_THRESHOLD
    ) {
      isAtBottomRef.current = true;
      virtualizer.scrollToIndex(recordCount - 1, { align: "end" });
    }
  }, [autoScroll, recordCount, virtualizer]);

  // Works out what happened to the focus once it is no longer in the list. The
  // user moved it away, or the focused row went away: its record was evicted or
  // filtered out, or it was scrolled out of the rendered window. In that case
  // the browser drops the focus to the page, so hand it to a row that is there.
  const settleFocus = useCallback(() => {
    const el = containerRef.current;
    const row = focusedRowRef.current;
    if (!(el && row) || el.contains(document.activeElement)) {
      return;
    }
    focusedRowRef.current = null;
    if (!row.isConnected && document.activeElement === document.body) {
      el.querySelector<HTMLElement>("[data-lt-row]")?.focus({ preventScroll: true });
      return;
    }
    releaseHold();
  }, [releaseHold]);

  // Not every browser sends a focus event when the focused element is removed.
  useEffect(settleFocus);

  // The scroll container unmounts while the list is empty; treat the next
  // batch of logs as a fresh start instead of keeping a stale "scrolled up".
  useEffect(() => {
    if (recordCount === 0) {
      isAtBottomRef.current = true;
      focusedRowRef.current = null;
      holdRef.current = null;
    }
  }, [recordCount]);

  // Native listeners: React's onFocus and onBlur would make the scroll container
  // look like a control, and it is not one. The container is only there with rows.
  const hasRows = recordCount > 0;
  useEffect(() => {
    const el = containerRef.current;
    if (!(hasRows && el)) {
      return;
    }
    const handleFocusIn = (event: FocusEvent) => {
      if (!(event.target instanceof HTMLElement)) {
        return;
      }
      focusedRowRef.current = event.target;
      if (event.target.matches(":focus-visible")) {
        holdRef.current ??= { following: isAtBottomRef.current, scrollTop: el.scrollTop };
      } else {
        releaseHold();
      }
    };
    // Removing a focused row sends this too, in some browsers, while the row is
    // still in the document. Look again once the change is done.
    const handleFocusOut = () => queueMicrotask(settleFocus);
    el.addEventListener("focusin", handleFocusIn);
    el.addEventListener("focusout", handleFocusOut);
    return () => {
      el.removeEventListener("focusin", handleFocusIn);
      el.removeEventListener("focusout", handleFocusOut);
    };
  }, [hasRows, releaseHold, settleFocus]);

  const handleScroll = useCallback(() => {
    const el = containerRef.current;
    if (!el) {
      return;
    }
    isAtBottomRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < STICK_THRESHOLD;
    // Back at the newest logs: pick up from here once the focus leaves.
    if (isAtBottomRef.current && holdRef.current !== null) {
      holdRef.current = { following: true, scrollTop: el.scrollTop };
    }
  }, []);

  if (records.length === 0) {
    return (
      <div data-testid="log-list-empty" style={emptyStyle}>
        {filtered ? "No logs match the filters" : "No logs yet"}
      </div>
    );
  }

  const virtualItems = virtualizer.getVirtualItems();

  return (
    <div
      data-lt-list=""
      data-testid="log-list"
      onScroll={handleScroll}
      ref={containerRef}
      style={containerStyle}
    >
      {/* Spacer sized to the full list, with only the visible window rendered */}
      <div
        style={{
          height: `${virtualizer.getTotalSize()}px`,
          position: "relative",
          width: "100%",
        }}
      >
        <div
          style={{
            left: 0,
            position: "absolute",
            top: 0,
            transform: `translateY(${virtualItems[0]?.start ?? 0}px)`,
            width: "100%",
          }}
        >
          {virtualItems.map((virtualItem) => {
            const record = records[virtualItem.index];
            return (
              <div
                data-index={virtualItem.index}
                key={virtualItem.key}
                ref={virtualizer.measureElement}
              >
                <LogRow
                  detailId={detailId}
                  onToggle={onToggle}
                  record={record}
                  selected={expandedId === record.id}
                />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
