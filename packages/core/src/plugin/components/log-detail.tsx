import { safeStringify } from "../../safe-json";
import type { DevtoolsLogRecord } from "../../types";
import { categoryLabel, formatDateTime } from "../format";
import { XIcon } from "../icons";
import { JsonHighlight } from "../json-highlight";
import { buttonStyle, getLevelColors, sectionBarStyle, theme } from "../theme";

const paneStyle = {
  display: "flex",
  // As tall as the column it is in, so a long record scrolls inside it.
  flex: 1,
  flexDirection: "column",
  minHeight: 0,
  minWidth: 0,
} as const;

const closeStyle = {
  ...buttonStyle,
  marginLeft: "auto",
  padding: 0,
} as const;

// Scrolls as one: the message, the fields and the data of a record can each be long.
const bodyStyle = {
  flex: 1,
  minHeight: 0,
  overflow: "auto",
  overscrollBehavior: "contain",
  scrollbarWidth: "thin",
} as const;

const summaryStyle = {
  alignItems: "flex-start",
  borderBottom: `1px solid ${theme.colors.border}`,
  display: "flex",
  gap: theme.spacing.xl,
  padding: `${theme.spacing.lg} ${theme.spacing.xl}`,
} as const;

const messageStyle = {
  color: theme.colors.textPrimary,
  flex: 1,
  fontSize: theme.fontSize.lg,
  fontWeight: 600,
  minWidth: 0,
  overflowWrap: "anywhere",
} as const;

const fieldsStyle = {
  display: "flex",
  flexDirection: "column",
  gap: theme.spacing.xs,
  padding: `${theme.spacing.md} ${theme.spacing.xl}`,
} as const;

const fieldStyle = {
  display: "flex",
  gap: theme.spacing.xl,
  justifyContent: "space-between",
} as const;

const fieldLabelStyle = { color: theme.colors.textSecondary, flexShrink: 0 } as const;

const fieldValueStyle = {
  color: theme.colors.textPrimary,
  fontFamily: theme.fontFamily.mono,
  textAlign: "right",
  wordBreak: "break-all",
} as const;

const dataStyle = {
  color: theme.colors.json.punctuation,
  fontFamily: theme.fontFamily.mono,
  fontSize: theme.fontSize.base,
  lineHeight: 1.5,
  margin: 0,
  padding: `${theme.spacing.lg} ${theme.spacing.xl}`,
  whiteSpace: "pre-wrap",
  wordBreak: "break-all",
} as const;

const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div style={fieldStyle}>
    <span style={fieldLabelStyle}>{label}</span>
    <span style={fieldValueStyle}>{children}</span>
  </div>
);

// Records do not change after they are logged, so build each one's JSON once,
// not every time its row is opened.
const propertiesJson = new WeakMap<DevtoolsLogRecord, string>();

function getPropertiesJson(record: DevtoolsLogRecord): string {
  let json = propertiesJson.get(record);
  if (json === undefined) {
    json = safeStringify(record.properties, 2);
    propertiesJson.set(record, json);
  }
  return json;
}

interface LogDetailProps {
  id?: string;
  onClose: () => void;
  record: DevtoolsLogRecord;
}

/** The pane beside the list that shows one record in full. */
export const LogDetail = ({ id, onClose, record }: LogDetailProps) => {
  const tone = getLevelColors(record.level);
  const hasProperties = Object.keys(record.properties).length > 0;

  return (
    <section aria-label="Log details" data-testid="log-detail" id={id} style={paneStyle}>
      <div style={sectionBarStyle}>
        Log Details
        <button
          aria-label="Close log details"
          data-lt-button=""
          data-lt-interactive=""
          data-testid="log-detail-close"
          onClick={onClose}
          style={closeStyle}
          title="Close log details"
          type="button"
        >
          <XIcon size={12} />
        </button>
      </div>

      {/* Focusable, so the keyboard can scroll a record taller than the pane. */}
      {/* biome-ignore lint/a11y/useSemanticElements: a fieldset brings its own border and legend layout */}
      <div
        aria-label="Log record"
        data-lt-interactive=""
        role="group"
        style={bodyStyle}
        // biome-ignore lint/a11y/noNoninteractiveTabindex: a scrollable region has to take focus
        tabIndex={0}
      >
        <div style={summaryStyle}>
          <span data-testid="log-detail-message" style={messageStyle}>
            {record.messageText}
          </span>
          <span
            data-testid="log-detail-level"
            style={{
              background: tone.bg,
              border: `1px solid ${tone.color}`,
              borderRadius: theme.radius.md,
              color: tone.color,
              flexShrink: 0,
              fontWeight: 600,
              padding: `${theme.spacing.xs} ${theme.spacing.lg}`,
            }}
          >
            {record.level}
          </span>
        </div>

        <div style={fieldsStyle}>
          <Field label="Time">{formatDateTime(record.timestamp)}</Field>
          <Field label="Category">
            <span style={{ color: theme.colors.accent }}>
              {categoryLabel(record.category.join("."))}
            </span>
          </Field>
          {record.caller ? <Field label="Caller">{record.caller}</Field> : null}
        </div>

        {hasProperties && (
          <>
            <div style={{ ...sectionBarStyle, borderTop: `1px solid ${theme.colors.border}` }}>
              Data
            </div>
            <pre data-testid="log-detail-data" style={dataStyle}>
              <JsonHighlight text={getPropertiesJson(record)} />
            </pre>
          </>
        )}
      </div>
    </section>
  );
};
