import { theme } from "./theme";

const STYLE_ID = "logtape-devtools-plugin-styles";

/**
 * Inject once: box sizing, focus rings, hover colours, the narrow-list layout and reduced motion.
 * Kept as a JS-injected stylesheet so `sideEffects: false` stays accurate
 * (no separate CSS import for bundlers to drop).
 *
 * A hover changes a border or a surface the text is checked against, never a
 * `filter`: brightening a badge takes its white text under 4.5:1.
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
[data-lt-input]::placeholder {
  color: ${theme.colors.textMuted};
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

  [data-lt-button]:hover,
  [data-lt-level]:hover {
    border-color: ${theme.colors.textPrimary} !important;
  }

  [data-lt-clear-btn]:hover {
    color: ${theme.colors.textPrimary} !important;
  }

  [data-lt-chip-remove]:hover {
    color: ${theme.colors.white} !important;
  }
}

[data-lt-list] {
  container-type: inline-size;
}

/* A narrow list has no room for the caller, and a narrower one none for the
   time. Both are still in the open row's detail. */
@container (max-width: 420px) {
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
