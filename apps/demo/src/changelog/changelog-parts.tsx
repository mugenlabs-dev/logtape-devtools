import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import type { ReactNode } from "react";

import { PACKAGE_RELEASES } from "../content/changelog-package";
import { SITE_CHANGES } from "../content/changelog-website";
import { GITHUB_REPO_URL, SITE_NAME } from "../content/site";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** `2026-11-19` to `Nov 19, 2026`. No `Date`, so the result is the same in any timezone. */
export const formatDate = (iso: string) => {
  const [year, month, day] = iso.split("-").map(Number);
  return `${MONTHS[month - 1]} ${day}, ${year}`;
};

const inlineCode = "rounded bg-code-bg px-1 py-0.5 font-mono text-[0.9em] text-text-primary";

/** Changelog text is plain, except that `backticks` mark code. */
export const InlineText = ({ text }: { text: string }) => {
  const nodes: ReactNode[] = [];
  // Each code span is keyed by where it starts in the text.
  let offset = 0;
  for (const [index, part] of text.split("`").entries()) {
    nodes.push(
      index % 2 === 1 ? (
        <code className={inlineCode} key={offset}>
          {part}
        </code>
      ) : (
        part
      )
    );
    offset += part.length + 1;
  }
  return nodes;
};

export const pullRequestUrl = (pr: number) => `${GITHUB_REPO_URL}/pull/${pr}`;

export const refLink = "lt-nav-link--muted lt-control text-text-muted no-underline";

export const changeItem =
  "relative ps-[18px] text-sm text-text-tertiary leading-relaxed before:absolute before:start-0.5 before:top-[0.8em] before:h-px before:w-1.5 before:bg-border-secondary before:content-['']";

const SEGMENTED_GROUP =
  "inline-flex items-center gap-0.5 rounded-lg border border-border-secondary bg-bg-tertiary p-0.5";
const SEGMENT = "lt-control rounded-md px-3 py-1 font-semibold text-[13px] no-underline";
const SEGMENT_ACTIVE = "bg-bg-secondary text-text-primary shadow-sm";
const SEGMENT_IDLE = "lt-nav-link--muted text-text-muted";

const TABS = [
  { count: PACKAGE_RELEASES.length, label: "Package", to: "/changelog" },
  { count: SITE_CHANGES.length, label: "Website", to: "/changelog/website" },
] as const;

/** Page frame shared by both changelogs: title, the Package | Website switch and a source link. */
export const ChangelogShell = ({
  children,
  source,
}: {
  children: ReactNode;
  source: { href: string; label: string };
}) => (
  <article className="py-16 pb-40 text-text-secondary content-grid">
    <div>
      <p className="mb-3 font-mono text-[12px] text-text-dimmed tracking-wide">
        <Link className="lt-footer-link text-accent-text no-underline" to="/">
          {SITE_NAME}
        </Link>
        <span aria-hidden="true"> / </span>
        <span>Changelog</span>
      </p>
      <h1
        className="m-0 font-bold text-text-primary tracking-tight"
        style={{ fontSize: "var(--text-page-title)" }}
      >
        Changelog
      </h1>
      <p className="mt-4 mb-0 max-w-[34rem] text-base text-text-muted leading-relaxed">
        What changed in the package and on this site, and the day each change shipped.
      </p>

      <div className="mt-9 mb-7 flex flex-wrap items-center justify-between gap-4">
        <nav aria-label="Changelogs" className={SEGMENTED_GROUP}>
          {TABS.map((tab) => (
            <Link
              activeOptions={{ exact: true }}
              activeProps={{ className: SEGMENT_ACTIVE }}
              className={SEGMENT}
              inactiveProps={{ className: SEGMENT_IDLE }}
              key={tab.to}
              to={tab.to}
            >
              {tab.label}
              <span className="ms-1 font-medium text-[12px] text-text-dimmed">{tab.count}</span>
            </Link>
          ))}
        </nav>
        <a
          className={`inline-flex items-center gap-1 text-[13px] ${refLink}`}
          href={source.href}
          rel="noopener noreferrer"
          target="_blank"
        >
          {source.label}
          <ArrowUpRight aria-hidden size={13} />
        </a>
      </div>

      {children}
    </div>
  </article>
);

/** One dated row: the date in the margin, the entry beside it. */
export const Entry = ({
  children,
  date,
  id,
}: {
  children: ReactNode;
  date: string;
  id?: string;
}) => (
  <article
    className="grid gap-1.5 border-border-primary border-t py-8 sm:grid-cols-[108px_minmax(0,1fr)] sm:gap-7 sm:py-10"
    id={id}
  >
    <time className="font-mono text-[12px] text-text-dimmed sm:pt-[9px]" dateTime={date}>
      {formatDate(date)}
    </time>
    <div className="min-w-0">{children}</div>
  </article>
);
