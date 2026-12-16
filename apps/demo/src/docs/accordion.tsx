import type { ReactNode } from "react";
import { ChevronRightIcon } from "../icons";

/** A native `<details>`, so the browser handles the keyboard, the state and find-in-page. */
export const Accordion = ({ children, title }: { children: ReactNode; title: string }) => (
  // Padding sits on the inner wrapper, not on ::details-content, which animates its height.
  <details className="lt-accordion lt-card group border-border-secondary bg-card-bg border">
    <summary className="text-text-muted inline-flex w-full cursor-pointer list-none items-center gap-[0.4em] p-5 text-sm font-medium [&::-webkit-details-marker]:hidden">
      <ChevronRightIcon
        className="lt-chevron lt-icon-cap transition-transform duration-200 group-open:rotate-90"
        size={14}
        style={{ transitionTimingFunction: "var(--ease-out)" }}
      />
      {title}
    </summary>
    <div className="px-5 pb-5">{children}</div>
  </details>
);
