import { theme } from "./theme";

const STYLE_ID = "logtape-devtools-plugin-styles";

/**
 * Inject once: box sizing, focus rings, hover colours, the narrow layouts and reduced motion.
 * Kept as a JS-injected stylesheet so `sideEffects: false` stays accurate
 * (no separate CSS import for bundlers to drop).
 *
 * A hover changes a surface the text is checked against, never a `filter`:
 * brightening a chip takes its text under 4.5:1. The colours are references to
 * the palette's variables, so one stylesheet serves both palettes.
 */
export const ensurePluginStyles = (): void => {
  if (typeof document === "undefined") {
    return;
  }
  if (document.querySelector(`#${STYLE_ID}`) !== null) {
    return;
  }

  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = `
/* The panel's sizes are border-box sizes. Not every host page resets this. */
[data-lt-root],
[data-lt-root] *,
[data-lt-popup],
[data-lt-popup] * {
  box-sizing: border-box;
}

[data-lt-interactive]:focus-visible,
[data-lt-input]:focus-visible,
[data-lt-input-box]:focus-within {
  outline: 2px solid ${theme.colors.accent} !important;
  outline-offset: 1px;
}

[data-lt-row]:focus-visible {
  outline-offset: -2px;
}

/* A browser's own placeholder grey is under 4.5:1 on the panel. */
[data-lt-input]::placeholder,
[data-lt-input-box] input::placeholder {
  color: ${theme.colors.textSecondary};
  opacity: 1;
}

/* The option the arrow keys or the pointer are on. */
[data-lt-popup] [data-highlighted] {
  background: ${theme.colors.surfaceHover};
}

@media (hover: hover) {
  [data-lt-row][aria-expanded="false"]:hover {
    background: ${theme.colors.surfaceHover} !important;
  }

  [data-lt-button]:hover {
    background: ${theme.colors.controlHover} !important;
  }

  [data-lt-clear-btn]:hover {
    text-decoration: underline;
  }
}

[data-lt-list],
[data-lt-toolbar] {
  container-type: inline-size;
}

/* A toolbar too narrow for its first row leaves out the panel's name and each
   level's dot (its count has the same colour), and shortens the levels' names
   to the ones the rows show. */
@container (max-width: 760px) {
  [data-lt-wordmark],
  [data-lt-level-dot],
  [data-lt-level-name] {
    display: none;
  }

  [data-lt-level-abbr] {
    display: inline !important;
  }
}

/* Narrower still, the two fields give up width and Pause and Clear are their
   icons, so the second row stays on a line. The buttons' names are hidden from
   the eye only: a screen reader still reads them. */
@container (max-width: 480px) {
  [data-lt-search] {
    flex-basis: 80px !important;
  }

  [data-lt-category-field] {
    min-width: 0 !important;
  }

  [data-lt-button-label] {
    clip-path: inset(50%);
    height: 1px;
    overflow: hidden;
    position: absolute;
    white-space: nowrap;
    width: 1px;
  }
}

/* A narrow list has no room for the caller, and a narrower one none for the
   time. Both are still in the record's detail. */
@container (max-width: 560px) {
  [data-lt-caller] {
    display: none;
  }
}

@container (max-width: 340px) {
  [data-lt-time] {
    display: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  [data-lt-root],
  [data-lt-root] *,
  [data-lt-popup] * {
    transition: none !important;
  }
}
`.trim();
  document.head.appendChild(style);
};
