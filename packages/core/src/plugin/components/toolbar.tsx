import { Combobox } from "@base-ui/react/combobox";
import { Popover } from "@base-ui/react/popover";
import { Debouncer } from "@tanstack/pacer";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import type { LogLevel } from "../../types";
import { LOG_LEVELS } from "../../types";
import { categoryLabel } from "../format";
import { CheckIcon, ChevronDownIcon, PauseIcon, PlayIcon, Trash2Icon, XIcon } from "../icons";
import { theme } from "../theme";
import { getLevelLabel } from "./level-badge";

interface ToolbarProps {
  categories: string[];
  categoryFilter: string[];
  filteredCount: number;
  levelFilter: Set<LogLevel>;
  onCategoryFilterChange: (value: string[]) => void;
  onClear: () => void;
  onLevelFilterChange: (levels: Set<LogLevel>) => void;
  onPause: () => void;
  onResume: () => void;
  /** Called with the debounced search term. The toolbar owns the input value. */
  onSearchTextChange: (value: string) => void;
  paused: boolean;
  totalCount: number;
}

/** The smallest a pointer target may be (WCAG 2.2, 2.5.8). */
const MIN_TARGET = "24px";

const buttonStyle = {
  background: theme.colors.surfaceHover,
  border: `1px solid ${theme.colors.border}`,
  borderRadius: theme.radius.md,
  color: theme.colors.textPrimary,
  cursor: "pointer",
  fontFamily: theme.fontFamily.sans,
  fontSize: theme.fontSize.md,
  minHeight: MIN_TARGET,
  padding: `${theme.spacing.sm} ${theme.spacing.lg}`,
  transition: "background 0.1s, border-color 0.1s",
  width: "100%",
} as const;

const inputStyle = {
  background: theme.colors.surface,
  border: `1px solid ${theme.colors.borderInput}`,
  borderRadius: theme.radius.md,
  color: theme.colors.textPrimary,
  fontFamily: theme.fontFamily.sans,
  fontSize: theme.fontSize.md,
  padding: `${theme.spacing.sm} ${theme.spacing.lg}`,
  transition: "border-color 0.15s",
  width: "100%",
} as const;

const sectionHeaderStyle = {
  alignItems: "center",
  display: "flex",
  justifyContent: "space-between",
  minHeight: MIN_TARGET,
} as const;

const clearButtonStyle = {
  background: "none",
  border: "none",
  color: theme.colors.textMuted,
  cursor: "pointer",
  fontSize: "9px",
  minHeight: MIN_TARGET,
  minWidth: MIN_TARGET,
  padding: `0 ${theme.spacing.sm}`,
  transition: "color 0.1s",
} as const;

const sectionLabelStyle = {
  color: theme.colors.textMuted,
  fontSize: "9px",
  fontWeight: 600,
  letterSpacing: "0.05em",
  textTransform: "uppercase",
} as const;

const LevelToggle = ({
  level,
  active,
  pressed,
  onToggle,
}: {
  level: LogLevel;
  /** Visual state: lit when the level is included (all levels when no filter is set). */
  active: boolean;
  /** Semantic state: whether the user has explicitly selected this level. */
  pressed: boolean;
  onToggle: (level: LogLevel) => void;
}) => {
  const colors = theme.colors.levels[level];
  const handleClick = useCallback(() => onToggle(level), [level, onToggle]);

  return (
    <button
      aria-pressed={pressed}
      data-lt-interactive=""
      data-lt-level=""
      data-testid={`level-toggle-${level}`}
      onClick={handleClick}
      style={{
        background: active ? colors.badge : "transparent",
        border: `1px solid ${active ? colors.badge : theme.colors.border}`,
        borderRadius: theme.radius.sm,
        color: active ? colors.text : colors.color,
        cursor: "pointer",
        fontFamily: theme.fontFamily.mono,
        fontSize: theme.fontSize.sm,
        fontWeight: 600,
        lineHeight: 1,
        minHeight: MIN_TARGET,
        minWidth: MIN_TARGET,
        padding: "3px 0",
        textAlign: "center" as const,
        // Only the border fades. Fading the fill and the text passes through colours
        // under 4.5:1 on the way (a lit warning chip goes brown on brown).
        transition: "border-color 0.15s",
      }}
      title={`Filter ${level} logs`}
      type="button"
    >
      {getLevelLabel(level)}
    </button>
  );
};

export const Toolbar = ({
  paused,
  onPause,
  onResume,
  onClear,
  levelFilter,
  onLevelFilterChange,
  categories,
  categoryFilter,
  onCategoryFilterChange,
  onSearchTextChange,
  totalCount,
  filteredCount,
}: ToolbarProps) => {
  const levelsLabelId = useId();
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

  return (
    <div
      data-testid="toolbar"
      style={{
        display: "flex",
        flexDirection: "column",
        flexShrink: 0,
        // The panel is short inside the DevTools shell (about 270px at its
        // default height), and the whole toolbar has to fit in it.
        gap: theme.spacing.lg,
        height: "100%",
        minWidth: "200px",
        overflow: "auto",
        overscrollBehavior: "contain",
        padding: `${theme.spacing.lg} ${theme.spacing.xl}`,
      }}
    >
      {/* Log count */}
      <div
        style={{
          fontFamily: theme.fontFamily.mono,
          fontSize: theme.fontSize.md,
          textAlign: "center",
        }}
      >
        <span style={{ color: theme.colors.textPrimary, fontWeight: 600 }}>
          {filteredCount === totalCount ? `${totalCount}` : `${filteredCount} / ${totalCount}`}
        </span>{" "}
        <span style={{ color: theme.colors.textMuted }}>logs</span>
      </div>

      {/* Actions */}
      <div style={{ display: "grid", gap: theme.spacing.sm, gridTemplateColumns: "1fr 1fr" }}>
        <button
          data-lt-button=""
          data-lt-interactive=""
          onClick={paused ? onResume : onPause}
          style={{
            ...buttonStyle,
            background: paused ? theme.colors.levels.warning.badge : buttonStyle.background,
            color: paused ? theme.colors.levels.warning.text : buttonStyle.color,
          }}
          title={paused ? "Resume live updates" : "Pause live updates"}
          type="button"
        >
          <span style={{ alignItems: "center", display: "inline-flex", gap: "6px" }}>
            {paused ? <PlayIcon size={12} /> : <PauseIcon size={12} />}
            {paused ? "Resume" : "Pause"}
          </span>
        </button>

        <button
          data-lt-button=""
          data-lt-interactive=""
          onClick={onClear}
          style={buttonStyle}
          title="Clear all logs"
          type="button"
        >
          <span style={{ alignItems: "center", display: "inline-flex", gap: "6px" }}>
            <Trash2Icon size={12} />
            Clear
          </span>
        </button>
      </div>

      {/* Level filters. No gap: the header is as tall as its "clear" button. */}
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={sectionHeaderStyle}>
          <div id={levelsLabelId} style={sectionLabelStyle}>
            Levels
          </div>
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
        </div>
        {/* biome-ignore lint/a11y/useSemanticElements: a fieldset brings its own border and legend layout */}
        <div
          aria-labelledby={levelsLabelId}
          ref={levelGroupRef}
          role="group"
          style={{
            display: "grid",
            gap: theme.spacing.xs,
            gridTemplateColumns: "repeat(6, 1fr)",
          }}
        >
          {LOG_LEVELS.map((level) => (
            <LevelToggle
              active={levelFilter.size === 0 || levelFilter.has(level)}
              key={level}
              level={level}
              onToggle={handleLevelToggle}
              pressed={levelFilter.has(level)}
            />
          ))}
        </div>
      </div>

      {/* Text search. Above the category filter, so the categories picked there are
          listed at the bottom and move nothing. */}
      <div style={{ display: "flex", flexDirection: "column", gap: theme.spacing.sm }}>
        <div style={sectionLabelStyle}>Search</div>
        <input
          aria-label="Search logs"
          data-lt-input=""
          data-testid="search-input"
          onChange={handleSearchChange}
          placeholder="Search…"
          style={inputStyle}
          type="text"
          value={search}
        />
      </div>

      {/* Category filter: a button that opens a list with its own search field. */}
      <div ref={categorySectionRef} style={{ display: "flex", flexDirection: "column" }}>
        <div style={sectionHeaderStyle}>
          <div id={categoryLabelId} style={sectionLabelStyle}>
            Category
          </div>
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
        </div>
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
                  style={{ ...inputStyle, color: theme.colors.textMuted, cursor: "default" }}
                >
                  No categories yet
                </div>
              }
            />
            <Popover.Portal>
              <Popover.Positioner sideOffset={6} style={{ zIndex: 999_999 }}>
                <Popover.Popup
                  data-lt-popup=""
                  style={{
                    background: theme.colors.surface,
                    border: `1px solid ${theme.colors.border}`,
                    borderRadius: theme.radius.md,
                    boxShadow: "0 8px 24px rgba(0,0,0,0.5)",
                    fontSize: theme.fontSize.sm,
                    maxWidth: "200px",
                    padding: `${theme.spacing.sm} ${theme.spacing.lg}`,
                  }}
                >
                  <p style={{ color: theme.colors.textMuted, lineHeight: 1.4, margin: 0 }}>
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
              data-lt-button=""
              data-lt-category-field=""
              data-lt-interactive=""
              data-testid="category-trigger"
              ref={categoryTriggerRef}
              style={{
                ...inputStyle,
                alignItems: "center",
                color: categoryFilter.length === 0 ? theme.colors.textMuted : inputStyle.color,
                cursor: "pointer",
                display: "flex",
                gap: theme.spacing.sm,
                justifyContent: "space-between",
                minHeight: MIN_TARGET,
              }}
            >
              <span id={categoryValueId}>
                {categoryFilter.length === 0
                  ? "All categories"
                  : `${categoryFilter.length} selected`}
              </span>
              <ChevronDownIcon size={12} />
            </Combobox.Trigger>
            {categoryFilter.length > 0 && (
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: "3px",
                  marginTop: theme.spacing.sm,
                }}
              >
                {categoryFilter.map((cat) => (
                  <span
                    key={cat}
                    style={{
                      alignItems: "center",
                      background: "rgba(99, 102, 241, 0.15)",
                      border: "1px solid rgba(99, 102, 241, 0.3)",
                      borderRadius: theme.radius.sm,
                      color: theme.colors.accentHover,
                      display: "inline-flex",
                      fontFamily: theme.fontFamily.mono,
                      fontSize: "9px",
                      lineHeight: 1,
                      paddingLeft: theme.spacing.sm,
                    }}
                  >
                    {categoryLabel(cat)}
                    <button
                      aria-label={`Remove ${categoryLabel(cat)}`}
                      data-lt-chip-remove=""
                      data-lt-interactive=""
                      onClick={() => handleCategoryRemove(cat)}
                      style={{
                        alignItems: "center",
                        background: "none",
                        border: "none",
                        color: theme.colors.textMuted,
                        cursor: "pointer",
                        display: "inline-flex",
                        height: MIN_TARGET,
                        justifyContent: "center",
                        padding: 0,
                        transition: "color 0.1s",
                        width: MIN_TARGET,
                      }}
                      title={`Remove ${categoryLabel(cat)}`}
                      type="button"
                    >
                      <XIcon size={9} />
                    </button>
                  </span>
                ))}
              </div>
            )}
            <Combobox.Portal>
              <Combobox.Positioner align="start" sideOffset={4} style={{ zIndex: 999_999 }}>
                <Combobox.Popup
                  aria-labelledby={categoryLabelId}
                  data-lt-popup=""
                  style={{
                    background: theme.colors.surface,
                    border: `1px solid ${theme.colors.border}`,
                    borderRadius: theme.radius.md,
                    boxShadow: "0 8px 24px rgba(0,0,0,0.5)",
                    boxSizing: "border-box",
                    display: "flex",
                    flexDirection: "column",
                    // The popup is drawn outside the panel, so it does not inherit its font.
                    fontFamily: theme.fontFamily.sans,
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
                    style={{
                      ...inputStyle,
                      background: theme.colors.background,
                      boxSizing: "border-box",
                    }}
                  />
                  <Combobox.Empty>
                    <div
                      style={{
                        color: theme.colors.textMuted,
                        fontSize: theme.fontSize.sm,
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
    </div>
  );
};
