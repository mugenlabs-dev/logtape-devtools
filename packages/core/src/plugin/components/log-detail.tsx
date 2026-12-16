import { safeStringify } from "../../safe-json";
import type { DevtoolsLogRecord } from "../../types";
import { categoryLabel, formatDateTime } from "../format";
import { getLevelColors, theme } from "../theme";

const detailRowStyle = {
  display: "flex",
  gap: theme.spacing.lg,
  marginBottom: theme.spacing.md,
} as const;

const detailLabelStyle = {
  color: theme.colors.textMuted,
  flexShrink: 0,
  fontSize: theme.fontSize.md,
  minWidth: "72px",
  textAlign: "right",
} as const;

const detailValueStyle = {
  color: theme.colors.textPrimary,
  fontSize: theme.fontSize.base,
  wordBreak: "break-all",
} as const;

const containerStyle = {
  borderTop: `1px solid ${theme.colors.border}`,
  padding: `${theme.spacing.lg} ${theme.spacing.xl}`,
} as const;

const categoryStyle = {
  color: theme.colors.accent,
  fontFamily: theme.fontFamily.mono,
} as const;

const callerStyle = {
  color: theme.colors.textSecondary,
  fontFamily: theme.fontFamily.mono,
} as const;

const messageStyle = { color: theme.colors.textPrimary } as const;

const propertiesStyle = {
  background: "rgba(0,0,0,0.3)",
  borderRadius: theme.radius.md,
  color: theme.colors.textPrimary,
  fontFamily: theme.fontFamily.mono,
  fontSize: theme.fontSize.md,
  margin: 0,
  maxHeight: "200px",
  overflow: "auto",
  overscrollBehavior: "contain",
  padding: theme.spacing.lg,
  whiteSpace: "pre-wrap",
  wordBreak: "break-all",
} as const;

const DetailRow = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div style={detailRowStyle}>
    <span style={detailLabelStyle}>{label}</span>
    <span style={detailValueStyle}>{children}</span>
  </div>
);

// Records do not change after they are logged, so build each one's JSON once,
// not on every mount: the virtual list remounts an open row as it scrolls back
// into view.
const propertiesJson = new WeakMap<DevtoolsLogRecord, string>();

function getPropertiesJson(record: DevtoolsLogRecord): string {
  let json = propertiesJson.get(record);
  if (json === undefined) {
    json = safeStringify(record.properties, 2);
    propertiesJson.set(record, json);
  }
  return json;
}

export const LogDetail = ({ id, record }: { id?: string; record: DevtoolsLogRecord }) => {
  const levelColors = getLevelColors(record.level);
  const hasProperties = Object.keys(record.properties).length > 0;

  return (
    <div data-testid="log-detail" id={id} style={{ ...containerStyle, background: levelColors.bg }}>
      <DetailRow label="Time">{formatDateTime(record.timestamp)}</DetailRow>
      <DetailRow label="Level">
        <span style={{ color: levelColors.color, fontWeight: 600 }}>{record.level}</span>
      </DetailRow>
      <DetailRow label="Category">
        <span style={categoryStyle}>{categoryLabel(record.category.join("."))}</span>
      </DetailRow>
      {record.caller ? (
        <DetailRow label="Caller">
          <span style={callerStyle}>{record.caller}</span>
        </DetailRow>
      ) : null}
      <DetailRow label="Message">
        <span style={messageStyle}>{record.messageText}</span>
      </DetailRow>

      {hasProperties && (
        <DetailRow label="Data">
          {/* Focusable, so the keyboard can scroll data taller than the box. */}
          {/* biome-ignore lint/a11y/useSemanticElements: a fieldset cannot hold preformatted text */}
          <pre
            aria-label="Data"
            data-lt-interactive=""
            role="group"
            style={propertiesStyle}
            // biome-ignore lint/a11y/noNoninteractiveTabindex: a scrollable region has to take focus
            tabIndex={0}
          >
            {getPropertiesJson(record)}
          </pre>
        </DetailRow>
      )}
    </div>
  );
};
