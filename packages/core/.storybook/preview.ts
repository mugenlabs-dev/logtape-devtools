import type { Preview } from "@storybook/react";
import { createElement } from "react";
import { ensurePluginStyles } from "../src/plugin/plugin-styles";
import { palettes, themeVariables } from "../src/plugin/theme";

ensurePluginStyles();

const preview: Preview = {
  // Every story's test ends with the accessibility check, after its play function.
  // The check moves the pointer through Vitest's browser API, so it runs under
  // `pnpm test-storybook` (Vitest's mode is "test") and not in the Storybook UI.
  afterEach: async (context) => {
    if (import.meta.env.MODE === "test") {
      const { checkAccessibility } = await import("./accessibility");
      await checkAccessibility(context);
    }
  },
  decorators: [
    // What the panel's root does for the panel: a story of one part has no root to do it.
    // The accessibility check repaints this in the light palette for its second pass.
    (Story) =>
      createElement(
        "div",
        { "data-lt-theme": "dark", style: { ...themeVariables("dark"), display: "contents" } },
        createElement(Story)
      ),
  ],
  parameters: {
    backgrounds: {
      default: "dark",
      values: [
        { name: "dark", value: palettes.dark.background },
        { name: "light", value: palettes.light.background },
      ],
    },
    layout: "fullscreen",
  },
};

export default preview;
