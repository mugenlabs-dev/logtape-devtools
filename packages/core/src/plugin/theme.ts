import type { CSSProperties } from "react";
import type { LogLevel } from "../types";

/**
 * Internal plugin chrome tokens. Not part of the public package API.
 *
 * The colours follow TanStack Query Devtools, in a dark and a light palette.
 * Each is a hex colour, so `theme.test.ts` can measure its contrast.
 */
const dark = {
  /** The focus ring, a category in a row, a chosen category's tick. */
  accent: "#9b8afb",
  background: "#191c24",
  border: "#292e3d",
  // The outline of a text field or the category button: all that marks one out, so 3:1 on the panel.
  borderField: "#667085",
  borderInput: "#313749",
  /** A button at rest and under the pointer. */
  control: "#212530",
  controlHover: "#292e3d",
  /** A record's data. */
  json: {
    key: "#d0d5dd",
    literal: "#5fe9d0",
    number: "#fec84b",
    punctuation: "#98a2b3",
    string: "#9b8afb",
  },
  /** A text field, and the category list. */
  surface: "#111318",
  /** A bar that heads a section of the detail. */
  surfaceBar: "#212530",
  surfaceHover: "#212530",
  surfaceSelected: "#292e3d",
  textPrimary: "#d0d5dd",
  textSecondary: "#98a2b3",
  /**
   * A chip: a level on a row and on its filter, a count, a chosen category.
   * A picked filter's count swaps the two, and so does a fatal row.
   */
  tone: {
    blue: { bg: "#194185", color: "#84caff" },
    darkRed: { bg: "#450a0a", color: "#f87171" },
    green: { bg: "#054f31", color: "#6ce9a6" },
    purple: { bg: "#3e1c96", color: "#bdb4fe" },
    red: { bg: "#7f1d1d", color: "#fca5a5" },
    yellow: { bg: "#7a2e0e", color: "#fec84b" },
  },
  /** The two ends of the gradient that "DevTools" is written in. */
  wordmarkFrom: "#f97066",
  wordmarkTo: "#fdb022",
};

export type Palette = typeof dark;

const light: Palette = {
  accent: "#6938ef",
  background: "#f9fafb",
  border: "#d0d5dd",
  borderField: "#667085",
  borderInput: "#d0d5dd",
  control: "#f2f4f7",
  controlHover: "#eaecf0",
  json: {
    key: "#344054",
    literal: "#125d56",
    number: "#b54708",
    punctuation: "#475467",
    string: "#6938ef",
  },
  surface: "#f2f4f7",
  surfaceBar: "#eaecf0",
  surfaceHover: "#eaecf0",
  surfaceSelected: "#eaecf0",
  textPrimary: "#344054",
  textSecondary: "#475467",
  tone: {
    blue: { bg: "#d1e9ff", color: "#175cd3" },
    darkRed: { bg: "#fecaca", color: "#991b1b" },
    green: { bg: "#d1fadf", color: "#027a48" },
    purple: { bg: "#ebe9fe", color: "#5925dc" },
    red: { bg: "#fee2e2", color: "#b91c1c" },
    yellow: { bg: "#fef0c7", color: "#b54708" },
  },
  wordmarkFrom: "#b42318",
  wordmarkTo: "#b54708",
};

export const palettes = { dark, light };

export type ThemeName = keyof typeof palettes;

interface Tokens {
  [name: string]: string | Tokens;
}

const VARIABLE_PREFIX = "--lt-dt";

/** The same tokens, each holding a reference to its CSS variable in place of a colour. */
const references = <T extends Tokens>(tokens: T, prefix = VARIABLE_PREFIX): T =>
  Object.fromEntries(
    Object.entries(tokens).map(([name, value]) => [
      name,
      typeof value === "string" ? `var(${prefix}-${name})` : references(value, `${prefix}-${name}`),
    ])
  ) as T;

const declarations = (tokens: Tokens, prefix = VARIABLE_PREFIX): [string, string][] =>
  Object.entries(tokens).flatMap(([name, value]): [string, string][] =>
    typeof value === "string"
      ? [[`${prefix}-${name}`, value]]
      : declarations(value, `${prefix}-${name}`)
  );

const variables: Record<ThemeName, Record<string, string>> = {
  dark: Object.fromEntries(declarations(dark)),
  light: Object.fromEntries(declarations(light)),
};

/**
 * The CSS variables of a palette, as a style. Whatever reads `theme.colors`
 * must be inside an element that has them: the panel's root sets them, and so
 * does a popup, which is drawn outside the root.
 */
export const themeVariables = (name: ThemeName): CSSProperties => variables[name] as CSSProperties;

export const theme = {
  /** Not colours but references to them: the palette in force gives each its value. */
  colors: references(dark),

  fontFamily: {
    mono: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
    sans: "ui-sans-serif, Inter, system-ui, sans-serif",
  },

  fontSize: {
    base: "12px",
    lg: "13px",
    md: "11px",
    xl: "14px",
    xs: "10px",
  },

  radius: {
    md: "4px",
    round: "50%",
    sm: "2px",
  },

  spacing: {
    lg: "8px",
    md: "6px",
    sm: "4px",
    xl: "12px",
    xs: "2px",
  },
} as const;

/** The smallest a pointer target may be (WCAG 2.2, 2.5.8). */
export const MIN_TARGET = "24px";

export type Tone = (typeof theme.colors.tone)[keyof typeof theme.colors.tone];

const LEVEL_TONES: Record<LogLevel, keyof typeof theme.colors.tone> = {
  debug: "green",
  error: "red",
  fatal: "darkRed",
  info: "blue",
  trace: "purple",
  warning: "yellow",
};

/**
 * The colours of a level, falling back to "info" for levels this version does
 * not know about (the LogTape peer range allows newer levels to appear).
 */
export const getLevelColors = (level: string): Tone =>
  theme.colors.tone[
    (LEVEL_TONES as Record<string, keyof typeof theme.colors.tone>)[level] ?? "blue"
  ];

/** Read by screen readers only. Needs a positioned ancestor: the panel's root is one. */
export const visuallyHiddenStyle = {
  clipPath: "inset(50%)",
  height: "1px",
  overflow: "hidden",
  position: "absolute",
  whiteSpace: "nowrap",
  width: "1px",
} as const;

/** A text field, or a button drawn as one. */
export const fieldStyle = {
  alignItems: "center",
  background: theme.colors.surface,
  border: `1px solid ${theme.colors.borderField}`,
  borderRadius: theme.radius.md,
  color: theme.colors.textPrimary,
  display: "flex",
  fontFamily: theme.fontFamily.sans,
  fontSize: theme.fontSize.md,
  gap: theme.spacing.md,
  minHeight: MIN_TARGET,
  padding: `0 ${theme.spacing.lg}`,
} as const;

/** A plain button of the panel. Its hover colour is in the injected stylesheet. */
export const buttonStyle = {
  alignItems: "center",
  background: theme.colors.control,
  border: `1px solid ${theme.colors.borderInput}`,
  borderRadius: theme.radius.md,
  color: theme.colors.textPrimary,
  cursor: "pointer",
  display: "inline-flex",
  flexShrink: 0,
  fontFamily: theme.fontFamily.sans,
  fontSize: theme.fontSize.md,
  gap: theme.spacing.md,
  justifyContent: "center",
  minHeight: MIN_TARGET,
  minWidth: MIN_TARGET,
  padding: `0 ${theme.spacing.lg}`,
  transition: "background 0.1s",
  whiteSpace: "nowrap",
} as const;

/** The bar that names a section of the detail. */
export const sectionBarStyle = {
  alignItems: "center",
  background: theme.colors.surfaceBar,
  borderBottom: `1px solid ${theme.colors.border}`,
  color: theme.colors.textPrimary,
  display: "flex",
  flexShrink: 0,
  fontSize: theme.fontSize.base,
  fontWeight: 500,
  gap: theme.spacing.md,
  minHeight: "28px",
  padding: `0 ${theme.spacing.xl}`,
} as const;

/** A small filled label: a count on a level's filter. */
export const chipStyle = (tone: { bg: string; color: string }) =>
  ({
    background: tone.bg,
    borderRadius: theme.radius.sm,
    color: tone.color,
    flexShrink: 0,
    fontSize: theme.fontSize.md,
    fontVariantNumeric: "tabular-nums",
    fontWeight: 600,
    lineHeight: "16px",
    padding: `0 ${theme.spacing.sm}`,
  }) as const;
