import { useEffect, useRef, useState } from "react";

/** Under this width the list and the detail do not fit side by side. */
export const NARROW_WIDTH = 560;

/**
 * Whether the element given the returned ref is narrower than {@link NARROW_WIDTH}.
 * The panel is measured, not the window: it sits in a devtools pane of any width.
 */
export const useIsNarrow = <T extends HTMLElement>() => {
  const ref = useRef<T>(null);
  const [isNarrow, setIsNarrow] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (element == null || typeof ResizeObserver === "undefined") {
      return;
    }
    const observer = new ResizeObserver(([entry]) => {
      if (entry) {
        setIsNarrow(entry.contentRect.width < NARROW_WIDTH);
      }
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
    };
  }, []);

  return { isNarrow, ref };
};
