import { SITE_CHANGES } from "../content/changelog-website";
import { GITHUB_REPO_URL } from "../content/site";
import { Badge, type BadgeVariant } from "../docs/badge";
import { ChangelogShell, Entry, InlineText, pullRequestUrl, refLink } from "./changelog-parts";
import type { SiteTag } from "./types";

const TAG_VARIANT: Record<SiteTag, BadgeVariant> = {
  Design: "default",
  Docs: "default",
  Fix: "muted",
  Infrastructure: "muted",
  Performance: "green",
  Playground: "default",
};

export const WebsiteChangelog = () => (
  <ChangelogShell
    source={{ href: `${GITHUB_REPO_URL}/tree/main/apps/demo`, label: "Site source on GitHub" }}
  >
    {SITE_CHANGES.map((change) => (
      <Entry date={change.date} key={`${change.date} ${change.title}`}>
        <h2 className="m-0 font-semibold text-lg text-text-primary tracking-tight sm:pt-1">
          {change.title}
        </h2>
        <ul className="m-0 mt-4 grid list-none gap-3 p-0">
          {change.items.map((item) => (
            <li
              className="grid gap-1 text-sm text-text-tertiary leading-relaxed sm:grid-cols-[116px_minmax(0,1fr)] sm:gap-3"
              key={item.text}
            >
              <span className="sm:pt-[3px]">
                <Badge variant={TAG_VARIANT[item.tag]}>{item.tag}</Badge>
              </span>
              <span>
                <InlineText text={item.text} />
              </span>
            </li>
          ))}
        </ul>
        {change.prs.length > 0 && (
          <p className="mt-5 mb-0 flex flex-wrap gap-x-3.5 gap-y-1 font-mono text-[12px] text-text-dimmed">
            {change.prs.map((pr) => (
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
          </p>
        )}
      </Entry>
    ))}
  </ChangelogShell>
);
