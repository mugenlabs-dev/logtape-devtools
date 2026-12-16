import type { ReactNode } from "react";

const colors = {
  default: "bg-accent/10 text-accent-text border-accent/20",
  green: "bg-accent-green/10 text-accent-green-text border-accent-green/20",
  muted: "bg-bg-tertiary text-text-muted border-border-secondary",
};

export type BadgeVariant = keyof typeof colors;

/** Small coloured pill for a tag. */
export const Badge = ({
  children,
  variant = "default",
}: {
  children: ReactNode;
  variant?: BadgeVariant;
}) => (
  <span
    className={`inline-block rounded-full border px-2 py-0.5 font-mono text-[11px] leading-tight ${colors[variant]}`}
  >
    {children}
  </span>
);
