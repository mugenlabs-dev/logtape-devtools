import type { LucideIcon } from "lucide-react";
import { Code, Layers, LifeBuoy, Package, Rocket, Zap } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

// Shown from 1048px, where it fits beside the content: `.lt-docs-sidebar` in styles.css.

interface SectionDef {
  icon: LucideIcon;
  id: string;
  label: string;
}

const sections: SectionDef[] = [
  { icon: Package, id: "installation", label: "Installation" },
  { icon: Zap, id: "quick-start", label: "Quick Start" },
  { icon: Layers, id: "advanced-setup", label: "Advanced Setup" },
  { icon: Rocket, id: "production", label: "Production" },
  { icon: Code, id: "api", label: "API Reference" },
  { icon: LifeBuoy, id: "troubleshooting", label: "Troubleshooting" },
];

const NavItem = ({
  active,
  icon: Icon,
  id,
  label,
  onClick,
}: SectionDef & { active: boolean; onClick: (id: string) => void }) => (
  <a
    aria-current={active ? "location" : undefined}
    className={`lt-control flex items-center gap-2 border-s-2 px-3 py-2 text-[13px] ${
      active
        ? "border-accent text-text-primary font-semibold"
        : "text-text-muted hover:text-text-primary border-transparent"
    }`}
    href={`#${id}`}
    onClick={() => onClick(id)}
  >
    <Icon
      aria-hidden
      className={`lt-icon-cap shrink-0 ${active ? "text-accent-text" : "text-text-dimmed"}`}
      size={15}
    />
    {label}
  </a>
);

export const SidebarNav = () => {
  const [activeId, setActiveId] = useState("");
  const isClickScrolling = useRef(false);
  const clickTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    // Watch each whole section, not its heading, so the mark is right in the
    // middle of a long section too.
    const idBySection = new Map<Element, string>();
    for (const { id } of sections) {
      const anchor = document.querySelector(`#${id}`);
      const section = anchor?.closest("section") ?? anchor;
      if (section) {
        idBySection.set(section, id);
      }
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (isClickScrolling.current) {
          return;
        }
        for (const entry of entries) {
          const id = idBySection.get(entry.target);
          if (entry.isIntersecting && id !== undefined) {
            setActiveId(id);
          }
        }
      },
      { rootMargin: "-20% 0px -70% 0px", threshold: 0 }
    );

    for (const section of idBySection.keys()) {
      observer.observe(section);
    }

    return () => {
      observer.disconnect();
      clearTimeout(clickTimer.current);
    };
  }, []);

  // The link itself scrolls. While it does, the sections passing by must not
  // take the mark away from the one that was picked.
  const handleClick = useCallback((id: string) => {
    setActiveId(id);
    isClickScrolling.current = true;
    // A quick second pick starts the wait again.
    clearTimeout(clickTimer.current);
    clickTimer.current = setTimeout(() => {
      isClickScrolling.current = false;
    }, 800);
  }, []);

  return (
    <nav
      aria-label="On this page"
      className="sticky top-[calc(var(--header-block-size)+1.25rem)] flex flex-col gap-1.5"
    >
      <span className="text-text-dimmed mb-2 px-3 text-[11px] font-semibold tracking-wide uppercase">
        On this page
      </span>
      {sections.map((section) => (
        <NavItem
          active={activeId === section.id}
          key={section.id}
          onClick={handleClick}
          {...section}
        />
      ))}
    </nav>
  );
};
