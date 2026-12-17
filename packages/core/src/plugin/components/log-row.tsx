import { memo, useCallback } from "react";
import type { DevtoolsLogRecord } from "../../types";
import { categoryLabel, formatTime } from "../format";
import { MIN_TARGET, theme } from "../theme";
import { LevelBadge } from "./level-badge";

interface LogRowProps {
  /** The id of the detail pane, which this row opens. */
  detailId: string;
  onToggle: (id: string | null) => void;
  record: DevtoolsLogRecord;
  /** Whether the detail pane shows this row's record. */
  selected: boolean;
}

const rowStyle = {
  alignItems: "center",
  border: "none",
  borderBottom: `1px solid ${theme.colors.border}`,
  color: theme.colors.textPrimary,
  cursor: "pointer",
  display: "flex",
  fontFamily: theme.fontFamily.mono,
  fontSize: theme.fontSize.base,
  gap: theme.spacing.lg,
  minHeight: MIN_TARGET,
  overflow: "hidden",
  padding: `0 ${theme.spacing.xl} 0 0`,
  textAlign: "left",
  transition: "background 0.1s",
  width: "100%",
} as const;

const timestampStyle = {
  color: theme.colors.textSecondary,
  flexShrink: 0,
} as const;

// In a narrow panel the caller gives way first, then the category. The message
// has no width of its own to lose, and keeps a floor.
const categoryStyle = {
  color: theme.colors.accent,
  flexShrink: 1,
  maxWidth: "180px",
  minWidth: "3ch",
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
} as const;

const messageStyle = {
  flex: "1 1 0",
  minWidth: "12ch",
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
} as const;

const callerStyle = {
  color: theme.colors.textSecondary,
  // Far above the category's 1, so the caller takes nearly all of the squeeze.
  flexShrink: 1000,
  fontSize: theme.fontSize.md,
  maxWidth: "200px",
  minWidth: 0,
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
} as const;

const LogRowComponent = ({ detailId, record, selected, onToggle }: LogRowProps) => {
  const handleClick = useCallback(() => {
    onToggle(selected ? null : record.id);
  }, [selected, onToggle, record.id]);

  return (
    <button
      // The detail pane only exists while a row is open, so only then is there an id to name.
      aria-controls={selected ? detailId : undefined}
      aria-expanded={selected}
      data-lt-interactive=""
      data-lt-record={record.id}
      data-lt-row=""
      data-testid="log-row"
      onClick={handleClick}
      style={{
        ...rowStyle,
        background: selected ? theme.colors.surfaceSelected : "transparent",
      }}
      type="button"
    >
      <LevelBadge level={record.level} />

      <span data-lt-time="" data-testid="log-row-time" style={timestampStyle}>
        {formatTime(record.timestamp)}
      </span>

      <span data-testid="log-row-category" style={categoryStyle}>
        {categoryLabel(record.category.join("."))}
      </span>

      <span data-testid="log-row-message" style={messageStyle}>
        {record.messageText}
      </span>

      {/* Caller (right-aligned) */}
      {record.caller ? (
        <span data-lt-caller="" data-testid="log-row-caller" style={callerStyle}>
          {record.caller}
        </span>
      ) : null}
    </button>
  );
};

/** Memoised so a new batch of records only re-renders the rows that changed. */
export const LogRow = memo(LogRowComponent);
