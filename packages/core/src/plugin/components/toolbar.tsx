import { Combobox } from "@base-ui/react/combobox";
import { Popover } from "@base-ui/react/popover";
import { Debouncer } from "@tanstack/pacer";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import type { LogLevel } from "../../types";
import { LOG_LEVELS } from "../../types";
import { categoryLabel } from "../format";
import {
  CheckIcon,
  ChevronDownIcon,
  PauseIcon,
  PlayIcon,
  SearchIcon,
  Trash2Icon,
  XIcon,
} from "../icons";
import type { ThemeName } from "../theme";
import {
  buttonStyle,
  chipStyle,
  fieldStyle,
  getLevelColors,
  MIN_TARGET,
  theme,
  themeVariables,
  visuallyHiddenStyle,
} from "../theme";
import { getLevelLabel } from "./level-badge";

interface ToolbarProps {
  categories: string[];
  categoryFilter: string[];
  filteredCount: number;
  /** How many of the logs the panel holds are of each level, whatever the filters. */
  levelCounts: Record<LogLevel, number>;
  levelFilter: Set<LogLevel>;
  onCategoryFilterChange: (value: string[]) => void;
  onClear: () => void;
  onLevelFilterChange: (levels: Set<LogLevel>) => void;
  onPause: () => void;
  onResume: () => void;
  /** Called with the debounced search term. The toolbar owns the input value. */
  onSearchTextChange: (value: string) => void;
  paused: boolean;
  /** The palette in force. A popup is drawn outside the panel's root, so it sets the palette itself. */
  themeName: ThemeName;
  totalCount: number;
}

// The two rows wrap in a narrow panel, where they do not fit on a line each.
const headStyle = {
  alignItems: "center",
  borderBottom: `1px solid ${theme.colors.border}`,
  display: "flex",
  flexWrap: "wrap",
  gap: `${theme.spacing.md} ${theme.spacing.xl}`,
  padding: `${theme.spacing.lg} ${theme.spacing.xl}`,
} as const;

const toolsStyle = {
  alignItems: "center",
  borderBottom: `1px solid ${theme.colors.border}`,
  display: "flex",
  flexWrap: "wrap",
  gap: theme.spacing.md,
  padding: `${theme.spacing.md} ${theme.spacing.xl}`,
} as const;

const groupStyle = {
  alignItems: "center",
  display: "flex",
  flexWrap: "wrap",
  gap: theme.spacing.md,
  minWidth: 0,
} as const;

// Holds the count of logs too: on a row of its own, a narrow toolbar would give
// the count a line to itself under the levels.
const levelsStyle = { ...groupStyle, flex: 1 } as const;

const countStyle = {
  color: theme.colors.textSecondary,
  flexShrink: 0,
  fontSize: theme.fontSize.md,
  fontVariantNumeric: "tabular-nums",
  marginLeft: "auto",
  whiteSpace: "nowrap",
} as const;

const clearButtonStyle = {
  background: "none",
  border: "none",
  color: theme.colors.textSecondary,
  cursor: "pointer",
  fontFamily: theme.fontFamily.sans,
  fontSize: theme.fontSize.md,
  minHeight: MIN_TARGET,
  minWidth: MIN_TARGET,
  padding: `0 ${theme.spacing.sm}`,
} as const;

const searchInputStyle = {
  background: "transparent",
  border: "none",
  color: theme.colors.textPrimary,
  flex: 1,
  fontFamily: theme.fontFamily.sans,
  fontSize: theme.fontSize.md,
  minWidth: 0,
  // The box around the field shows the focus ring.
  outline: "none",
  padding: 0,
} as const;

const popupStyle = {
  background: theme.colors.surface,
  border: `1px solid ${theme.colors.border}`,
  borderRadius: theme.radius.md,
  boxShadow: "0 8px 24px rgba(0,0,0,0.3)",
  color: theme.colors.textPrimary,
  // The popup is drawn outside the panel, so it does not inherit its font.
  fontFamily: theme.fontFamily.sans,
} as const;

/**
 * The panel's name, written the way TanStack's own devtools write theirs.
 * Left out of a narrow toolbar: the tab above the panel already names it.
 */
const Wordmark = () => (
  <div
    data-lt-wordmark=""
    style={{ flexShrink: 0, fontWeight: 700, lineHeight: 1, userSelect: "none" }}
  >
    <div style={{ color: theme.colors.textPrimary, fontSize: theme.fontSize.xl }}>LOGTAPE</div>
    <div
      style={{
        backgroundClip: "text",
        backgroundImage: `linear-gradient(to right, ${theme.colors.wordmarkFrom}, ${theme.colors.wordmarkTo})`,
        // Kept under the gradient for whatever does not paint it.
        color: theme.colors.wordmarkFrom,
        fontSize: theme.fontSize.md,
        WebkitBackgroundClip: "text",
        WebkitTextFillColor: "transparent",
      }}
    >
      DevTools
    </div>
  </div>
);

const levelName = (level: LogLevel): string => level.charAt(0).toUpperCase() + level.slice(1);

const LevelToggle = ({
  count,
  level,
  pressed,
  onToggle,
}: {
  count: number;
  level: LogLevel;
  /** Whether the user has picked this level. With none picked, every level is shown. */
  pressed: boolean;
  onToggle: (level: LogLevel) => void;
}) => {
  const tone = getLevelColors(level);
  const handleClick = useCallback(() => onToggle(level), [level, onToggle]);

  return (
    <button
      aria-pressed={pressed}
      // A picked level keeps its colour under the pointer.
      data-lt-button={pressed ? undefined : ""}
      data-lt-interactive=""
      data-testid={`level-toggle-${level}`}
      onClick={handleClick}
      style={{
        alignItems: "center",
        background: pressed ? tone.bg : theme.colors.control,
        border: `1px solid ${pressed ? tone.color : theme.colors.borderInput}`,
        borderRadius: theme.radius.md,
        color: pressed ? tone.color : theme.colors.textPrimary,
        cursor: "pointer",
        display: "inline-flex",
        flexShrink: 0,
        fontFamily: theme.fontFamily.sans,
        fontSize: theme.fontSize.base,
        fontWeight: 500,
        gap: theme.spacing.md,
        minHeight: MIN_TARGET,
        padding: `0 ${theme.spacing.sm} 0 ${theme.spacing.lg}`,
        // Only the border fades. Fading the fill and the text passes through colours
        // under 4.5:1 on the way.
        transition: "border-color 0.15s",
      }}
      title={`Filter ${level} logs`}
      type="button"
    >
      <span
        data-lt-level-dot=""
        style={{
          background: tone.color,
          borderRadius: theme.radius.round,
          flexShrink: 0,
          height: "6px",
          width: "6px",
        }}
      />
      <span data-lt-level-name="">{levelName(level)}</span>
      {/* A narrow toolbar shows this in place of the name, so the six levels stay on a line. */}
      <span data-lt-level-abbr="" style={{ display: "none" }}>
        {getLevelLabel(level)}
      </span>
      <span
        data-testid={`level-count-${level}`}
        style={chipStyle(pressed ? { bg: tone.color, color: tone.bg } : tone)}
      >
        {count}
      </span>
    </button>
  );
};

export const Toolbar = ({
  paused,
  onPause,
  onResume,
  onClear,
  levelCounts,
  levelFilter,
  onLevelFilterChange,
  categories,
  categoryFilter,
  onCategoryFilterChange,
  onSearchTextChange,
  themeName,
  totalCount,
  filteredCount,
}: ToolbarProps) => {
  const categoryLabelId = useId();
  const categoryValueId = useId();
  const levelGroupRef = useRef<HTMLDivElement>(null);
  const categoryTriggerRef = useRef<HTMLButtonElement>(null);
  const categorySectionRef = useRef<HTMLDivElement>(null);
  const restoreCategoryFocus = useRef(false);

  useEffect(() => {
    const section = categorySectionRef.current;
    // Base UI keeps a hidden form input after the category button, and hands
    // focus back to the button when it gets it. Left in the Tab order it traps
    // the keyboard there: Tab never gets past the button.
    section?.querySelector('input[aria-hidden="true"]')?.setAttribute("tabindex", "-1");

    // Removing the last chip after Clear leaves no categories, so the button the
    // focus moved to is replaced by the "No categories yet" box. Follow it there.
    if (restoreCategoryFocus.current) {
      restoreCategoryFocus.current = false;
      if (!section?.contains(document.activeElement)) {
        section?.querySelector<HTMLElement>("[data-lt-category-field]")?.focus();
      }
    }
  });

  // The toolbar is the single source of truth for the search input; the parent
  // only ever receives the debounced value.
  const [search, setSearch] = useState("");
  const debouncedSearch = useMemo(
    () => new Debouncer(onSearchTextChange, { wait: 200 }),
    [onSearchTextChange]
  );

  useEffect(() => () => debouncedSearch.cancel(), [debouncedSearch]);

  const handleSearchChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const { value } = e.target;
      setSearch(value);
      debouncedSearch.maybeExecute(value);
    },
    [debouncedSearch]
  );

  const handleLevelToggle = useCallback(
    (level: LogLevel) => {
      const next = new Set(levelFilter);
      if (next.has(level)) {
        next.delete(level);
      } else {
        next.add(level);
      }
      onLevelFilterChange(next);
    },
    [levelFilter, onLevelFilterChange]
  );

  // A "clear" button and a chip's remove button take themselves off the page.
  // Focus moves to what they acted on, or it would fall back to the document.
  const handleLevelClear = useCallback(() => {
    levelGroupRef.current?.querySelector("button")?.focus();
    onLevelFilterChange(new Set());
  }, [onLevelFilterChange]);

  const handleCategoryClear = useCallback(() => {
    restoreCategoryFocus.current = true;
    categoryTriggerRef.current?.focus();
    onCategoryFilterChange([]);
  }, [onCategoryFilterChange]);

  const handleCategoryRemove = useCallback(
    (category: string) => {
      restoreCategoryFocus.current = true;
      categoryTriggerRef.current?.focus();
      onCategoryFilterChange(categoryFilter.filter((c) => c !== category));
    },
    [categoryFilter, onCategoryFilterChange]
  );

  const popupTheme = {
    ...themeVariables(themeName),
    // Draws the native parts of a field to match.
    colorScheme: themeName,
  } as const;
  const pausedTone = theme.colors.tone.yellow;
  const chipTone = theme.colors.tone.purple;

  return (
    <div data-lt-toolbar="" data-testid="toolbar" style={{ flexShrink: 0 }}>
      {/* The name, the levels with how many logs each has, and how many logs are shown. */}
      <div style={headStyle}>
        <Wordmark />

        {/* biome-ignore lint/a11y/useSemanticElements: a fieldset brings its own border and legend layout */}
        <div aria-label="Levels" ref={levelGroupRef} role="group" style={levelsStyle}>
          {LOG_LEVELS.map((level) => (
            <LevelToggle
              count={levelCounts[level]}
              key={level}
              level={level}
              onToggle={handleLevelToggle}
              pressed={levelFilter.has(level)}
            />
          ))}
          {levelFilter.size > 0 && (
            <button
              data-lt-clear-btn=""
              data-lt-interactive=""
              onClick={handleLevelClear}
              style={clearButtonStyle}
              title="Show all levels"
              type="button"
            >
              clear
            </button>
          )}
          <div data-testid="log-count" style={countStyle}>
            <span style={{ color: theme.colors.textPrimary, fontWeight: 600 }}>
              {filteredCount === totalCount ? `${totalCount}` : `${filteredCount} / ${totalCount}`}
            </span>{" "}
            logs
          </div>
        </div>
      </div>

      {/* Search, then the category filter. The categories picked are listed after
          its button, so they move nothing that comes before them. */}
      <div style={toolsStyle}>
        {/* Grows from the narrowest it is of use, so a narrow toolbar keeps its controls on a line. */}
        <div
          data-lt-input-box=""
          data-lt-search=""
          style={{ ...fieldStyle, flex: "1 1 120px", maxWidth: "240px" }}
        >
          <SearchIcon color={theme.colors.textSecondary} size={12} style={{ flexShrink: 0 }} />
          <input
            aria-label="Search logs"
            data-testid="search-input"
            onChange={handleSearchChange}
            placeholder="Search logs"
            style={searchInputStyle}
            type="text"
            value={search}
          />
        </div>

        <div ref={categorySectionRef} style={groupStyle}>
          <span id={categoryLabelId} style={visuallyHiddenStyle}>
            Category
          </span>
          {categories.length === 0 ? (
            <Popover.Root>
              <Popover.Trigger
                delay={300}
                nativeButton={false}
                openOnHover
                render={
                  // Said in words, not by fading the text: at half opacity it is under 4.5:1.
                  <div
                    data-lt-category-field=""
                    data-lt-interactive=""
                    data-testid="category-trigger"
                    style={{ ...fieldStyle, color: theme.colors.textSecondary, cursor: "default" }}
                  >
                    No categories yet
                  </div>
                }
              />
              <Popover.Portal>
                <Popover.Positioner sideOffset={6} style={{ zIndex: 999_999 }}>
                  <Popover.Popup
                    data-lt-popup=""
                    data-lt-theme={themeName}
                    style={{
                      ...popupTheme,
                      ...popupStyle,
                      fontSize: theme.fontSize.md,
                      maxWidth: "200px",
                      padding: `${theme.spacing.sm} ${theme.spacing.lg}`,
                    }}
                  >
                    <p style={{ color: theme.colors.textSecondary, lineHeight: 1.4, margin: 0 }}>
                      Waiting for logs to populate available categories.
                    </p>
                  </Popover.Popup>
                </Popover.Positioner>
              </Popover.Portal>
            </Popover.Root>
          ) : (
            <Combobox.Root
              items={categories}
              itemToStringLabel={categoryLabel}
              multiple
              onValueChange={onCategoryFilterChange}
              value={categoryFilter}
            >
              {/* The search field is in the popup, so Base UI treats the popup as a
                  dialog of its own and leaves the rest of the page as it is. With
                  the field out here, it hid the page from screen readers while the
                  list was open. */}
              <Combobox.Trigger
                aria-labelledby={`${categoryLabelId} ${categoryValueId}`}
                data-lt-category-field=""
                data-lt-interactive=""
                data-testid="category-trigger"
                ref={categoryTriggerRef}
                style={{
                  ...fieldStyle,
                  cursor: "pointer",
                  justifyContent: "space-between",
                  minWidth: "150px",
                }}
              >
                <span id={categoryValueId}>
                  {categoryFilter.length === 0
                    ? "All categories"
                    : `${categoryFilter.length} selected`}
                </span>
                <ChevronDownIcon size={12} />
              </Combobox.Trigger>
              {categoryFilter.map((cat) => (
                <span
                  key={cat}
                  style={{
                    alignItems: "center",
                    background: chipTone.bg,
                    borderRadius: theme.radius.sm,
                    color: chipTone.color,
                    display: "inline-flex",
                    fontFamily: theme.fontFamily.mono,
                    fontSize: theme.fontSize.xs,
                    lineHeight: 1,
                    paddingLeft: theme.spacing.md,
                  }}
                >
                  {categoryLabel(cat)}
                  <button
                    aria-label={`Remove ${categoryLabel(cat)}`}
                    data-lt-interactive=""
                    onClick={() => handleCategoryRemove(cat)}
                    style={{
                      alignItems: "center",
                      background: "none",
                      border: "none",
                      color: "inherit",
                      cursor: "pointer",
                      display: "inline-flex",
                      height: MIN_TARGET,
                      justifyContent: "center",
                      padding: 0,
                      width: MIN_TARGET,
                    }}
                    title={`Remove ${categoryLabel(cat)}`}
                    type="button"
                  >
                    <XIcon size={10} />
                  </button>
                </span>
              ))}
              {categoryFilter.length > 0 && (
                <button
                  data-lt-clear-btn=""
                  data-lt-interactive=""
                  onClick={handleCategoryClear}
                  style={clearButtonStyle}
                  title="Clear all categories"
                  type="button"
                >
                  clear
                </button>
              )}
              <Combobox.Portal>
                <Combobox.Positioner align="start" sideOffset={4} style={{ zIndex: 999_999 }}>
                  <Combobox.Popup
                    aria-labelledby={categoryLabelId}
                    data-lt-popup=""
                    data-lt-theme={themeName}
                    style={{
                      ...popupTheme,
                      ...popupStyle,
                      display: "flex",
                      flexDirection: "column",
                      gap: theme.spacing.xs,
                      minWidth: "var(--anchor-width)",
                      padding: theme.spacing.xs,
                    }}
                  >
                    <Combobox.Input
                      aria-label="Search categories"
                      data-lt-input=""
                      data-testid="category-input"
                      placeholder="Search categories…"
                      style={{ ...fieldStyle, background: theme.colors.background, width: "100%" }}
                    />
                    <Combobox.Empty>
                      <div
                        style={{
                          color: theme.colors.textSecondary,
                          fontSize: theme.fontSize.md,
                          padding: `${theme.spacing.sm} ${theme.spacing.lg}`,
                        }}
                      >
                        No category matches.
                      </div>
                    </Combobox.Empty>
                    <Combobox.List style={{ maxHeight: "160px", overflow: "auto" }}>
                      {(item, index) => (
                        <Combobox.Item
                          index={index}
                          key={String(item)}
                          style={{
                            alignItems: "center",
                            borderRadius: theme.radius.sm,
                            color: theme.colors.textPrimary,
                            cursor: "pointer",
                            display: "flex",
                            fontFamily: theme.fontFamily.mono,
                            fontSize: theme.fontSize.md,
                            gap: theme.spacing.sm,
                            justifyContent: "space-between",
                            padding: `${theme.spacing.sm} ${theme.spacing.lg}`,
                            transition: "background 0.1s",
                          }}
                          value={item}
                        >
                          <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis" }}>
                            {categoryLabel(String(item))}
                          </span>
                          <Combobox.ItemIndicator>
                            <CheckIcon color={theme.colors.accent} size={14} />
                          </Combobox.ItemIndicator>
                        </Combobox.Item>
                      )}
                    </Combobox.List>
                  </Combobox.Popup>
                </Combobox.Positioner>
              </Combobox.Portal>
            </Combobox.Root>
          )}
        </div>

        <div style={{ display: "flex", gap: theme.spacing.md, marginLeft: "auto" }}>
          <button
            // While paused the button keeps its colour under the pointer.
            data-lt-button={paused ? undefined : ""}
            data-lt-interactive=""
            onClick={paused ? onResume : onPause}
            style={
              paused
                ? {
                    ...buttonStyle,
                    background: pausedTone.bg,
                    border: `1px solid ${pausedTone.color}`,
                    color: pausedTone.color,
                  }
                : buttonStyle
            }
            title={paused ? "Resume live updates" : "Pause live updates"}
            type="button"
          >
            {paused ? <PlayIcon size={12} /> : <PauseIcon size={12} />}
            <span data-lt-button-label="">{paused ? "Resume" : "Pause"}</span>
          </button>

          <button
            data-lt-button=""
            data-lt-interactive=""
            onClick={onClear}
            style={buttonStyle}
            title="Clear all logs"
            type="button"
          >
            <Trash2Icon size={12} />
            <span data-lt-button-label="">Clear</span>
          </button>
        </div>
      </div>
    </div>
  );
};
