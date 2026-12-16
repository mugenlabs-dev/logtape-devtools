import { useCallback, useRef } from "react";
import type { AnimatedIconHandle } from "./icons";
import { MoonIcon, SunIcon } from "./icons";
import { useTheme } from "./theme-context";

/** The header's icon buttons: this toggle and the GitHub link. */
export const HEADER_ICON_BUTTON =
  "lt-control lt-hit-44 flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-border-primary bg-bg-tertiary text-text-muted";

export const ThemeToggle = () => {
  const { theme, toggleTheme } = useTheme();
  const iconRef = useRef<AnimatedIconHandle>(null);
  const start = useCallback(() => iconRef.current?.startAnimation(), []);
  const stop = useCallback(() => iconRef.current?.stopAnimation(), []);

  return (
    <button
      aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
      className={HEADER_ICON_BUTTON}
      onClick={toggleTheme}
      onMouseEnter={start}
      onMouseLeave={stop}
      type="button"
    >
      {theme === "dark" ? (
        <SunIcon className="lt-icon-cap" ref={iconRef} size={15} />
      ) : (
        <MoonIcon className="lt-icon-cap" ref={iconRef} size={15} />
      )}
    </button>
  );
};
