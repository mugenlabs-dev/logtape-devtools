import { memo, useCallback, useId } from "react";
import type { DevtoolsLogRecord } from "../../types";
import { categoryLabel, formatTime } from "../format";
import { ChevronRightIcon } from "../icons";
import { getLevelColors, theme } from "../theme";
import { LevelBadge } from "./level-badge";
import { LogDetail } from "./log-detail";

interface LogRowProps {
  expanded: boolean;
  onToggle: (id: string | null) => void;
  record: DevtoolsLogRecord;
}

const rowStyle = {
  alignItems: "center",
  border: "none",
  borderBottom: `1px solid ${theme.colors.border}`,
  cursor: "pointer",
  display: "flex",
  gap: theme.spacing.lg,
  overflow: "hidden",
  padding: `${theme.spacing.md} ${theme.spacing.xl}`,
  textAlign: "left",
  transition: "background 0.1s",
  width: "100%",
} as const;

const timestampStyle = {
  color: theme.colors.textDimmed,
  flexShrink: 0,
  fontFamily: theme.fontFamily.mono,
  fontSize: theme.fontSize.md,
} as const;

// In a narrow panel the caller gives way first, then the category. The message
// has no width of its own to lose, and keeps a floor.
const categoryStyle = {
  color: theme.colors.accent,
  flexShrink: 1,
  fontFamily: theme.fontFamily.mono,
  fontSize: theme.fontSize.md,
  maxWidth: "180px",
  minWidth: "3ch",
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
} as const;

const messageStyle = {
  color: theme.colors.textPrimary,
  flex: "1 1 0",
  fontSize: theme.fontSize.base,
  minWidth: "12ch",
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
} as const;

const callerStyle = {
  color: theme.colors.textDimmed,
  // Far above the category's 1, so the caller takes nearly all of the squeeze.
  flexShrink: 1000,
  fontFamily: theme.fontFamily.mono,
  fontSize: theme.fontSize.sm,
  maxWidth: "200px",
  minWidth: 0,
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
} as const;

const chevronStyle = {
  color: theme.colors.textDimmed,
  display: "flex",
  flexShrink: 0,
  transition: "transform 0.15s",
} as const;

const LogRowComponent = ({ record, expanded, onToggle }: LogRowProps) => {
  const levelColors = getLevelColors(record.level);
  const detailId = useId();

  const handleClick = useCallback(() => {
    onToggle(expanded ? null : record.id);
  }, [expanded, onToggle, record.id]);

  return (
    <div>
      <button
        // The detail only exists while the row is open, so only then is there an id to name.
        aria-controls={expanded ? detailId : undefined}
        aria-expanded={expanded}
        data-lt-interactive=""
        data-lt-row=""
        data-testid="log-row"
        onClick={handleClick}
        style={{ ...rowStyle, background: expanded ? levelColors.bg : "transparent" }}
        type="button"
      >
        {/* Timestamp */}
        <span data-lt-time="" data-testid="log-row-time" style={timestampStyle}>
          {formatTime(record.timestamp)}
        </span>

        {/* Level badge */}
        <LevelBadge level={record.level} />

        {/* Category */}
        <span data-testid="log-row-category" style={categoryStyle}>
          {categoryLabel(record.category.join("."))}
        </span>

        {/* Message */}
        <span data-testid="log-row-message" style={messageStyle}>
          {record.messageText}
        </span>

        {/* Caller (right-aligned) */}
        {record.caller ? (
          <span data-lt-caller="" data-testid="log-row-caller" style={callerStyle}>
            {record.caller}
          </span>
        ) : null}

        {/* Expand indicator */}
        <span style={{ ...chevronStyle, transform: expanded ? "rotate(90deg)" : "rotate(0deg)" }}>
          <ChevronRightIcon size={12} />
        </span>
      </button>

      {expanded ? <LogDetail id={detailId} record={record} /> : null}
    </div>
  );
};

/** Memoised so a new batch of records only re-renders the rows that changed. */
export const LogRow = memo(LogRowComponent);
