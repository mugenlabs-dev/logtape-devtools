import { SiBun, SiNpm, SiPnpm, SiYarn } from "@icons-pack/react-simple-icons";
import type { ComponentType } from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { AnimatedIconHandle } from "../icons";
import { CheckIcon, CopyIcon } from "../icons";
import type { PM } from "./pm-context";
import { MANAGERS, usePm } from "./pm-context";

const pmIcons: Record<PM, ComponentType<{ className?: string; size: number; color: string }>> = {
  bun: SiBun,
  npm: SiNpm,
  pnpm: SiPnpm,
  yarn: SiYarn,
};

function getCommand(pm: PM, packages: string, dev: boolean): string {
  const flag = dev ? " -D" : "";
  switch (pm) {
    case "pnpm":
      return `pnpm add${flag} ${packages}`;
    case "npm":
      return `npm install${flag} ${packages}`;
    case "yarn":
      return `yarn add${flag} ${packages}`;
    case "bun":
      return `bun add${flag} ${packages}`;
    default:
      return `npm install${flag} ${packages}`;
  }
}

const CopyButton = ({ text }: { text: string }) => {
  const [copied, setCopied] = useState(false);
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const iconRef = useRef<AnimatedIconHandle>(null);
  const mountedRef = useRef(false);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (resetTimerRef.current != null) {
        clearTimeout(resetTimerRef.current);
      }
    };
  }, []);

  const startAnimation = useCallback(() => iconRef.current?.startAnimation(), []);
  const stopAnimation = useCallback(() => iconRef.current?.stopAnimation(), []);

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(text);
      // The page can be gone by the time the browser has copied it.
      if (!mountedRef.current) {
        return;
      }
      setCopied(true);
      if (resetTimerRef.current != null) {
        clearTimeout(resetTimerRef.current);
      }
      resetTimerRef.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard not available
    }
  }, [text]);

  return (
    <button
      aria-label="Copy to clipboard"
      className="lt-control lt-copy lt-hit-44 text-code-dimmed flex items-center justify-center rounded-md p-1.5"
      onClick={handleCopy}
      onMouseEnter={startAnimation}
      onMouseLeave={stopAnimation}
      title="Copy to clipboard"
      type="button"
    >
      {copied ? (
        <CheckIcon className="lt-icon-cap text-code-green" ref={iconRef} size={14} />
      ) : (
        <CopyIcon className="lt-icon-cap" ref={iconRef} size={14} />
      )}
    </button>
  );
};

export const InstallBlock = ({ dev = true, packages }: { dev?: boolean; packages: string }) => {
  const { pm, setPm } = usePm();
  const command = getCommand(pm, packages, dev);

  return (
    <div className="lt-card lt-card--sm border-border-secondary border">
      <div className="lt-card-chrome border-border-secondary bg-bg-tertiary flex border-b">
        {MANAGERS.map((m) => {
          const Icon = pmIcons[m];
          const active = pm === m;
          return (
            <button
              className={`lt-control lt-pm-tab inline-flex items-center gap-[0.4em] px-4 py-2 text-sm font-medium ${
                active ? "border-accent text-accent-text border-b-2" : "text-text-muted"
              }`}
              key={m}
              onClick={() => setPm(m)}
              type="button"
            >
              <Icon className="lt-icon-cap" color="currentColor" size={14} />
              {m}
            </button>
          );
        })}
      </div>
      <div className="lt-card-inner bg-code-block-bg m-[6px] flex items-center justify-between px-4 py-3">
        <code className="text-code-green font-mono text-sm">{command}</code>
        <CopyButton text={command} />
      </div>
    </div>
  );
};
