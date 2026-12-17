import type { LogLevel } from "../../types";
import { getLevelColors, theme } from "../theme";

const LEVEL_LABELS: Record<LogLevel, string> = {
  debug: "DBG",
  error: "ERR",
  fatal: "FTL",
  info: "INF",
  trace: "TRC",
  warning: "WRN",
};

/** The three letters a level is shown as on a row. */
export const getLevelLabel = (level: string): string =>
  (LEVEL_LABELS as Record<string, string | undefined>)[level] ?? level.toUpperCase();

/**
 * The colours a level is drawn in where it has to stand out: its tone, and for
 * fatal the tone's two colours swapped, which is a solid red.
 */
export const getLevelFill = (level: string): { background: string; color: string } => {
  const tone = getLevelColors(level);
  return level === "fatal"
    ? { background: tone.color, color: tone.bg }
    : { background: tone.bg, color: tone.color };
};

/** The cell that starts a row, the height of the row and filled with the level's colour. */
export const LevelBadge = ({ level }: { level: LogLevel }) => (
  <span
    style={{
      ...getLevelFill(level),
      alignItems: "center",
      alignSelf: "stretch",
      display: "flex",
      flexShrink: 0,
      fontFamily: theme.fontFamily.mono,
      fontSize: theme.fontSize.xs,
      fontWeight: 700,
      justifyContent: "center",
      letterSpacing: "0.03em",
      width: "38px",
    }}
  >
    {getLevelLabel(level)}
  </span>
);
