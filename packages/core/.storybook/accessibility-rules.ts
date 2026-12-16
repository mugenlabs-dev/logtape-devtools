import type { RunOptions } from "axe-core";

/**
 * What axe checks on the panel, in the story tests and in the demo's e2e test: WCAG 2 A and
 * AA, with the label-in-name rule, which axe leaves off unless asked.
 */
export const WCAG_RULES: RunOptions = {
  rules: { "label-content-name-mismatch": { enabled: true } },
  runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] },
};
