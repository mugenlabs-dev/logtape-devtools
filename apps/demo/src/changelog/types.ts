export type Bump = "major" | "minor" | "patch";

/** One published version of `@mugenlabs/logtape-devtools`. */
export interface PackageRelease {
  added: string[];
  breaking: string[];
  bump: Bump;
  changed: string[];
  /** The day it reached npm, as `YYYY-MM-DD` (UTC). */
  date: string;
  fixed: string[];
  /** One sentence on what the release is for. */
  headline: string;
  /** Pull request numbers. */
  prs: number[];
  /** GitHub release, or the release commit when there is no tag. */
  url: string;
  version: string;
}

export type SiteTag = "Docs" | "Playground" | "Design" | "Performance" | "Infrastructure" | "Fix";

/** One dated set of changes to this website. */
export interface SiteChange {
  /** The day it reached production, as `YYYY-MM-DD` (UTC). */
  date: string;
  items: { tag: SiteTag; text: string }[];
  /** Pull request numbers. */
  prs: number[];
  title: string;
}
