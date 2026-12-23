import { play } from "cuelume";
import type { ReactNode } from "react";
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useSyncExternalStore,
} from "react";

type Theme = "dark" | "light";

interface ThemeContextValue {
  theme: Theme;
  toggleTheme: (e?: React.MouseEvent) => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: "dark",
  toggleTheme: () => {
    // no-op default
  },
});

export const useTheme = () => useContext(ThemeContext);

const prefersReducedMotion = (): boolean =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---- light-switch click sound ----

const playLightSwitchSound = (targetTheme: Theme) => {
  try {
    play(targetTheme === "light" ? "tick" : "press");
  } catch {
    // audio unavailable — never break the toggle
  }
};

/** Flip data-theme / color-scheme only — tokens live in styles.css (light-dark). */
const applyTheme = (theme: Theme) => {
  const root = document.documentElement;
  root.dataset.theme = theme;
  root.style.colorScheme = theme;
};

const THEME_KEY = "logtape-devtools:theme";

const getSystemTheme = (): Theme =>
  window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";

const getSavedTheme = (): Theme => {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === "dark" || saved === "light") {
      return saved;
    }
  } catch {
    // localStorage unavailable
  }
  return getSystemTheme();
};

const readDomTheme = (): Theme => {
  const fromDom = document.documentElement.dataset.theme;
  return fromDom === "light" || fromDom === "dark" ? fromDom : getSavedTheme();
};

/** The boot script and applyTheme write data-theme on <html>; re-render when it changes. */
const subscribeToDomTheme = (onChange: () => void) => {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributeFilter: ["data-theme"] });
  return () => observer.disconnect();
};

/** The prerendered HTML is always dark, so hydration must start from dark too. */
const getServerTheme = (): Theme => "dark";

const animateViewTransition = (x: number, y: number) => {
  const maxRadius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y)
  );
  document.documentElement.animate(
    { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${maxRadius}px at ${x}px ${y}px)`] },
    {
      // Theme view-transition duration is an explicit exception to motion tokens (M6).
      duration: 500,
      easing: "ease-in-out",
      pseudoElement: "::view-transition-new(root)",
    }
  );
};

export const ThemeProvider = ({ children }: { children: ReactNode }) => {
  const theme = useSyncExternalStore(subscribeToDomTheme, readDomTheme, getServerTheme);

  // What the last click picked. The page gets it a moment later, when the view
  // transition starts, and a second click must not pick the same one again.
  const pickedTheme = useRef<Theme | null>(null);

  const toggleTheme = useCallback((e?: React.MouseEvent) => {
    const next = (pickedTheme.current ?? readDomTheme()) === "dark" ? "light" : "dark";
    pickedTheme.current = next;
    const reducedMotion = prefersReducedMotion();

    if (!reducedMotion) {
      playLightSwitchSound(next);
    }

    const x = e?.clientX ?? window.innerWidth / 2;
    const y = e?.clientY ?? 0;

    const applyNext = () => {
      applyTheme(next);
      try {
        localStorage.setItem(THEME_KEY, next);
      } catch {
        // localStorage unavailable
      }
    };

    if (!reducedMotion && typeof document.startViewTransition === "function") {
      const transition = document.startViewTransition(applyNext);
      transition.ready
        .then(() => animateViewTransition(x, y))
        .catch(() => {
          // Skipped, by a second click or a hidden tab. The theme still changes.
        });
    } else {
      applyNext();
    }
  }, []);

  const contextValue = useMemo(() => ({ theme, toggleTheme }), [theme, toggleTheme]);

  return <ThemeContext.Provider value={contextValue}>{children}</ThemeContext.Provider>;
};
