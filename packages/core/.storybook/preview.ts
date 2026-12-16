import type { Preview } from "@storybook/react";
import { ensurePluginStyles } from "../src/plugin/plugin-styles";
import { theme } from "../src/plugin/theme";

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
  parameters: {
    backgrounds: {
      default: "dark",
      values: [{ name: "dark", value: theme.colors.background }],
    },
    layout: "fullscreen",
  },
};

export default preview;
