import { ChevronDown } from "lucide-react";
import { useState } from "react";

import { PACKAGE_RELEASES } from "../content/changelog-package";
import { NPM_URL, PACKAGE_NAME } from "../content/site";
import { Badge } from "../docs/badge";
import {
  ChangelogShell,
  changeItem,
  Entry,
  InlineText,
  pullRequestUrl,
  refLink,
} from "./changelog-parts";
import type { PackageRelease } from "./types";

const GROUPS = [
  ["breaking", "Breaking"],
  ["added", "Added"],
  ["changed", "Changed"],
  ["fixed", "Fixed"],
] as const;

/** Changes shown before "Show more". A release with one more than this is shown whole. */
const VISIBLE = 5;

const Release = ({ latest, release }: { latest: boolean; release: PackageRelease }) => {
  const [expanded, setExpanded] = useState(false);

  // Each group's offset into the release's full list of changes.
  const groups: { items: string[]; key: string; label: string; offset: number }[] = [];
  let total = 0;
  for (const [key, label] of GROUPS) {
    if (release[key].length > 0) {
      groups.push({ items: release[key], key, label, offset: total });
      total += release[key].length;
    }
  }
  const collapsible = total > VISIBLE + 1;
  // Hidden changes stay in the HTML, so search engines and agents read the whole release.
  const isHidden = (index: number) => collapsible && !expanded && index >= VISIBLE;

  return (
    <Entry date={release.date} id={`v${release.version}`}>
      <div className="flex flex-wrap items-center gap-2.5">
        <h2 className="text-text-primary m-0 font-mono text-2xl font-bold tracking-tight">
          {release.version}
        </h2>
        <Badge variant={release.bump === "patch" ? "muted" : "default"}>{release.bump}</Badge>
        {latest ? <Badge variant="green">latest</Badge> : null}
      </div>
      <p className="text-text-secondary mt-2.5 mb-0 text-[15px] leading-relaxed">
        <InlineText text={release.headline} />
      </p>

      {groups.map((group) => (
        <section className="mt-6" hidden={isHidden(group.offset)} key={group.key}>
          <h3
            className={`m-0 text-[11px] font-semibold tracking-[0.06em] uppercase ${group.key === "breaking" ? "text-accent-text" : "text-text-dimmed"}`}
          >
            {group.label}
          </h3>
          <ul className="m-0 mt-2 grid list-none gap-2 p-0">
            {group.items.map((item, index) => (
              <li className={changeItem} hidden={isHidden(group.offset + index)} key={item}>
                <InlineText text={item} />
              </li>
            ))}
          </ul>
        </section>
      ))}

      {collapsible ? (
        <button
          aria-expanded={expanded}
          className="lt-control lt-control--ghost border-border-secondary text-text-muted mt-5 inline-flex cursor-pointer items-center gap-1.5 rounded-md border bg-transparent px-2.5 py-1.5 text-[13px] font-medium"
          onClick={() => setExpanded((value) => !value)}
          type="button"
        >
          {expanded ? "Show fewer" : `Show ${total - VISIBLE} more changes`}
          <ChevronDown
            aria-hidden
            className={`transition-transform duration-150 motion-reduce:transition-none ${expanded ? "rotate-180" : ""}`}
            size={13}
          />
        </button>
      ) : null}

      <p className="text-text-dimmed mt-5 mb-0 flex flex-wrap gap-x-3.5 gap-y-1 font-mono text-[12px]">
        {release.prs.map((pr) => (
          <a
            className={refLink}
            href={pullRequestUrl(pr)}
            key={pr}
            rel="noopener noreferrer"
            target="_blank"
          >
            #{pr}
          </a>
        ))}
        <a className={refLink} href={release.url} rel="noopener noreferrer" target="_blank">
          {release.url.includes("/releases/") ? "GitHub release" : "Release commit"} ↗
        </a>
      </p>
    </Entry>
  );
};

export const PackageChangelog = () => (
  <ChangelogShell source={{ href: NPM_URL, label: `${PACKAGE_NAME} on npm` }}>
    {PACKAGE_RELEASES.map((release, index) => (
      <Release key={release.version} latest={index === 0} release={release} />
    ))}
  </ChangelogShell>
);
