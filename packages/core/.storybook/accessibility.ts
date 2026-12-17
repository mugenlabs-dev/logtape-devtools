import axe from "axe-core";
import { userEvent } from "vitest/browser";
import type { ThemeName } from "../src/plugin/theme";
import { themeVariables } from "../src/plugin/theme";
import { WCAG_RULES } from "./accessibility-rules";

/**
 * The accessibility check every story gets, after its play function: axe on what the story
 * shows, then again with the pointer on each control in turn, since a hover changes colours.
 * All of it runs twice, in the dark palette and in the light one, since the panel is drawn in
 * either. A failure fails the story's test, so a story for each state of the panel is what
 * keeps the panel accessible. See "Accessibility" in CONTRIBUTING.md.
 */

const THEMES: readonly ThemeName[] = ["dark", "light"];

/**
 * Whatever sets a palette: the panel's root, the decorator that stands in for it, and a popup,
 * which is drawn outside both.
 */
const THEMED = "[data-lt-theme]";

const themeOf = (element: HTMLElement): ThemeName =>
  element.dataset.ltTheme === "light" ? "light" : "dark";

/** Repaints one element in a palette, the way the panel's root does when its theme changes. */
const paint = (element: HTMLElement, name: ThemeName): void => {
  element.dataset.ltTheme = name;
  for (const [variable, value] of Object.entries(themeVariables(name))) {
    element.style.setProperty(variable, String(value));
  }
  if (element.style.colorScheme !== "") {
    element.style.colorScheme = name;
  }
};

/** All a hover changes is colour. */
const HOVERED: axe.RunOptions = { runOnly: { type: "rule", values: ["color-contrast"] } };

/** The pointer entering one of these also enters everything around it, such as its row. */
const CONTROLS =
  'button:enabled, a[href], select:enabled, input:enabled, textarea:enabled, summary, [role="button"], [role="tab"], [tabindex]';

/** A colour in the middle of a 0.15s transition is not one the panel ever rests on. */
const NO_TRANSITIONS = "*, *::before, *::after { transition: none !important; }";

const nextFrame = (): Promise<void> =>
  new Promise((resolve) => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        resolve();
      });
    });
  });

const shortText = (element: Element): string =>
  (element.getAttribute("aria-label") ?? element.textContent ?? "")
    .replaceAll(/\s+/gu, " ")
    .trim()
    .slice(0, 60);

const describeControl = (element: Element): string =>
  `<${element.tagName.toLowerCase()}> "${shortText(element)}"`;

/** One line per failing element: the rule, where it is, and what axe measured. */
const failuresOf = (results: axe.AxeResults): string[] =>
  results.violations.flatMap((violation) =>
    violation.nodes.map((node) => {
      const measured = [...node.any, ...node.all, ...node.none].map((check) => check.message);
      return `${violation.id} at ${node.target.join(" ")}: ${measured.join(" ") || violation.help}`;
    })
  );

/** What axe finds wrong with the colours while the pointer is on one control. */
const failuresUnderPointer = async (
  control: Element,
  canvasElement: HTMLElement
): Promise<string[]> => {
  await userEvent.hover(control, { force: true });
  await nextFrame();
  return failuresOf(await axe.run(canvasElement, HOVERED));
};

/** What axe finds wrong with the story as it is painted now, at rest and under the pointer. */
const failuresAsPainted = async (canvasElement: HTMLElement): Promise<string[]> => {
  await nextFrame();
  // An open popup is drawn at the end of the page, outside the story's canvas.
  const popups = [...document.querySelectorAll("[data-lt-popup]")];
  const atRest = failuresOf(await axe.run({ include: [canvasElement, ...popups] }, WCAG_RULES));
  const seen = new Set(atRest);
  const failures = [...atRest];

  // The pointer cannot land on what nobody sees: Base UI keeps a form input of its own next
  // to a combobox, hidden from everyone, and a 1px "Dismiss" control for screen readers
  // while a popup is open.
  const controls = [...canvasElement.querySelectorAll(CONTROLS)].filter((control) => {
    const { height, width } = control.getBoundingClientRect();
    return height > 1 && width > 1 && control.closest('[aria-hidden="true"]') === null;
  });
  for (const control of controls) {
    if (!control.isConnected) {
      continue;
    }
    for (const failure of await failuresUnderPointer(control, canvasElement)) {
      if (!seen.has(failure)) {
        seen.add(failure);
        failures.push(`${failure} (with the pointer on ${describeControl(control)})`);
      }
    }
  }
  await userEvent.unhover(canvasElement);
  return failures;
};

export const checkAccessibility = async ({
  canvasElement,
}: {
  canvasElement: HTMLElement;
}): Promise<void> => {
  const noTransitions = document.createElement("style");
  noTransitions.textContent = NO_TRANSITIONS;
  document.head.append(noTransitions);
  const themed = [...document.querySelectorAll<HTMLElement>(THEMED)]
    .filter((element) => canvasElement.contains(element) || element.matches("[data-lt-popup]"))
    .map((element) => [element, themeOf(element)] as const);

  try {
    const failures: string[] = [];
    for (const name of THEMES) {
      for (const [element] of themed) {
        paint(element, name);
      }
      for (const failure of await failuresAsPainted(canvasElement)) {
        failures.push(`[${name}] ${failure}`);
      }
    }

    if (failures.length > 0) {
      throw new Error(
        `${failures.length} accessibility ${failures.length === 1 ? "failure" : "failures"}:\n${failures.join("\n")}`
      );
    }
  } finally {
    // The story is left as it was found.
    for (const [element, name] of themed) {
      paint(element, name);
    }
    noTransitions.remove();
  }
};
