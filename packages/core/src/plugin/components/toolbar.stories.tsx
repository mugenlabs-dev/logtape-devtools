import type { Meta, StoryObj } from "@storybook/react";
import { expect, fn, waitFor, within } from "storybook/test";
import { palettes, theme } from "../theme";
import { Toolbar } from "./toolbar";

const meta: Meta<typeof Toolbar> = {
  args: {
    categories: ["app", "app.auth", "app.db", "lib.http"],
    categoryFilter: [],
    filteredCount: 5,
    levelCounts: { debug: 1, error: 1, fatal: 0, info: 2, trace: 0, warning: 1 },
    levelFilter: new Set(),
    onCategoryFilterChange: fn(),
    onClear: fn(),
    onLevelFilterChange: fn(),
    onPause: fn(),
    onResume: fn(),
    onSearchTextChange: fn(),
    paused: false,
    themeName: "dark",
    totalCount: 5,
  },
  component: Toolbar,
  decorators: [
    (Story) => (
      // Stands in for the panel's root, which the panel's stylesheet is scoped to.
      <div
        data-lt-root=""
        style={{
          background: theme.colors.background,
          color: theme.colors.textPrimary,
          fontFamily: theme.fontFamily.sans,
          fontSize: theme.fontSize.base,
        }}
      >
        <Story />
      </div>
    ),
  ],
  title: "Components/Toolbar",
};

export default meta;
type Story = StoryObj<typeof Toolbar>;

export const Default: Story = {
  play: async ({ canvas, step }) => {
    await step("Verify toolbar renders", async () => {
      await canvas.findByTestId("toolbar");
      await expect(canvas.getByRole("button", { name: /Pause/u })).toBeInTheDocument();
      await expect(canvas.getByRole("button", { name: /Clear/u })).toBeInTheDocument();
      await expect(canvas.getByTestId("log-count")).toHaveTextContent("5 logs");
    });
    await step("The panel is named the way TanStack's devtools are", async () => {
      await expect(canvas.getByText("LOGTAPE")).toBeInTheDocument();
      await expect(canvas.getByText("DevTools")).toBeInTheDocument();
    });
    await step("In a toolbar this wide, the levels are named in full", async () => {
      await expect(canvas.getByText("LOGTAPE")).toBeVisible();
      await expect(canvas.getByText("Info")).toBeVisible();
      await expect(canvas.getByText("INF")).not.toBeVisible();
    });
    await step("Each level says how many logs it has", async () => {
      await expect(canvas.getByTestId("level-count-info")).toHaveTextContent("2");
      await expect(canvas.getByTestId("level-count-fatal")).toHaveTextContent("0");
      await expect(canvas.getByTestId("level-toggle-info")).toHaveAccessibleName("Info 2");
    });
  },
};

export const FilteredCount: Story = {
  args: { filteredCount: 2 },
  play: async ({ canvas, step }) => {
    await step("Says how many of the logs are shown", async () => {
      await expect(canvas.getByTestId("log-count")).toHaveTextContent("2 / 5 logs");
    });
  },
};

export const LevelToggle: Story = {
  play: async ({ canvas, userEvent, step, args }) => {
    await step("Click a level toggle", async () => {
      const errToggle = canvas.getByTestId("level-toggle-error");
      await userEvent.click(errToggle);
      await expect(args.onLevelFilterChange).toHaveBeenCalledTimes(1);
    });
  },
};

export const SearchFilter: Story = {
  play: async ({ canvas, userEvent, step, args }) => {
    await step("Type in search input", async () => {
      const searchInput = canvas.getByTestId("search-input");
      await userEvent.type(searchInput, "error");
      // Wait for the 200ms debounce to fire
      await new Promise((resolve) => setTimeout(resolve, 300));
      await expect(args.onSearchTextChange).toHaveBeenCalled();
    });
  },
};

export const CategoryCombobox: Story = {
  play: async ({ canvas, step }) => {
    await step("The category button says nothing is filtered out", async () => {
      const trigger = canvas.getByTestId("category-trigger");
      await expect(trigger).toHaveTextContent("All categories");
      await expect(trigger).toHaveAccessibleName("Category All categories");
    });
  },
};

// The search field is in the popup, so the popup is a dialog of its own and
// opening it takes nothing else away from a screen reader.
export const CategoryListOpen: Story = {
  play: async ({ canvas, userEvent, step }) => {
    const body = within(document.body);

    await step("The button opens the list, and the focus goes to its search field", async () => {
      await userEvent.click(canvas.getByTestId("category-trigger"));
      await body.findByRole("listbox");
      await expect(body.getByRole("dialog", { name: "Category" })).toBeInTheDocument();
      await waitFor(() => expect(body.getByTestId("category-input")).toHaveFocus());
      await expect(body.getAllByRole("option")).toHaveLength(4);
    });

    await step("The rest of the panel is still there for a screen reader", async () => {
      // By role: a query that leaves out what assistive technology cannot reach.
      const search = canvas.getByRole("textbox", { name: "Search logs" });
      await expect(search.closest('[aria-hidden="true"], [inert]')).toBeNull();
    });

    await step("The option the arrow keys are on stands out", async () => {
      await userEvent.keyboard("{ArrowDown}");
      const option = body.getByRole("option", { name: "app" });
      await waitFor(() => expect(option).toHaveAttribute("data-highlighted"));
      // The background fades in over 0.1s.
      await waitFor(() =>
        expect(option).toHaveStyle({ backgroundColor: palettes.dark.surfaceHover })
      );
    });

    await step("The placeholder is as readable as the labels", async () => {
      const field = body.getByTestId("category-input");
      await expect(getComputedStyle(field, "::placeholder").color).toBe(
        getComputedStyle(canvas.getByTestId("log-count")).color
      );
    });
  },
};

export const EscapeClosesTheCategoryList: Story = {
  play: async ({ canvas, userEvent, step }) => {
    const body = within(document.body);

    await step("The list opens", async () => {
      await userEvent.click(canvas.getByTestId("category-trigger"));
      await body.findByRole("listbox");
    });

    await step("Escape closes it and gives the focus back to the button", async () => {
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(body.queryByRole("listbox")).not.toBeInTheDocument());
      await expect(canvas.getByTestId("category-trigger")).toHaveFocus();
    });
  },
};

export const CategorySearchFindsNothing: Story = {
  play: async ({ canvas, userEvent, step }) => {
    const body = within(document.body);

    await step("A search no category matches says so", async () => {
      await userEvent.click(canvas.getByTestId("category-trigger"));
      await userEvent.type(await body.findByTestId("category-input"), "zzz");
      await expect(await body.findByText("No category matches.")).toBeVisible();
      await expect(body.queryByRole("option")).not.toBeInTheDocument();
    });
  },
};

export const PickingACategory: Story = {
  play: async ({ canvas, userEvent, step, args }) => {
    const body = within(document.body);

    await step("Searching narrows the list", async () => {
      await userEvent.click(canvas.getByTestId("category-trigger"));
      await userEvent.type(await body.findByTestId("category-input"), "app.");
      await waitFor(() => expect(body.getAllByRole("option")).toHaveLength(2));
    });

    await step("Picking one filters by it, and the list stays open for the next", async () => {
      await userEvent.click(body.getByRole("option", { name: "app.auth" }));
      await expect(args.onCategoryFilterChange).toHaveBeenCalledWith(
        ["app.auth"],
        expect.anything()
      );
      await expect(body.getByRole("listbox")).toBeInTheDocument();
    });
  },
};

export const NoCategories: Story = {
  args: { categories: [] },
  play: async ({ canvas, step }) => {
    await step("Says there are none yet, at full strength", async () => {
      const placeholder = canvas.getByTestId("category-trigger");
      await expect(placeholder).toHaveTextContent("No categories yet");
      await expect(getComputedStyle(placeholder).opacity).toBe("1");
    });
  },
};

export const SelectedFilters: Story = {
  args: {
    categoryFilter: ["app.auth", ""],
    filteredCount: 2,
    levelFilter: new Set(["error", "fatal"] as const),
  },
  play: async ({ canvas, step }) => {
    await step("The category button counts what is chosen", async () => {
      const trigger = canvas.getByTestId("category-trigger");
      await expect(trigger).toHaveTextContent("2 selected");
      await expect(trigger).toHaveAccessibleName("Category 2 selected");
    });
    await step("Each chip's remove button is named after its category", async () => {
      await expect(canvas.getByRole("button", { name: "Remove app.auth" })).toBeInTheDocument();
      // The root logger has no category.
      await expect(canvas.getByRole("button", { name: "Remove (root)" })).toBeInTheDocument();
    });
    await step("The level toggles are a named group", async () => {
      const group = canvas.getByRole("group", { name: "Levels" });
      await expect(within(group).getByRole("button", { name: "Error 1" })).toHaveAttribute(
        "aria-pressed",
        "true"
      );
      await expect(within(group).getByRole("button", { name: "Debug 1" })).toHaveAttribute(
        "aria-pressed",
        "false"
      );
    });
    await step("A picked level takes the colours of its tone", async () => {
      const { bg, color } = palettes.dark.tone.red;
      await expect(canvas.getByTestId("level-toggle-error")).toHaveStyle({
        backgroundColor: bg,
        color,
      });
      // Its count swaps them, so it still stands out from the pill.
      await expect(canvas.getByTestId("level-count-error")).toHaveStyle({
        backgroundColor: color,
        color: bg,
      });
    });
  },
};

export const ClearingAFilterKeepsFocus: Story = {
  args: {
    categoryFilter: ["app.auth"],
    levelFilter: new Set(["error"] as const),
  },
  play: async ({ canvas, userEvent, step, args }) => {
    await step("Clearing the levels moves focus to the first toggle", async () => {
      await userEvent.click(canvas.getByTitle("Show all levels"));
      await expect(args.onLevelFilterChange).toHaveBeenCalledWith(new Set());
      await expect(canvas.getByTestId("level-toggle-trace")).toHaveFocus();
    });
    await step("Removing a chip moves focus to the category button", async () => {
      await userEvent.click(canvas.getByRole("button", { name: "Remove app.auth" }));
      await expect(args.onCategoryFilterChange).toHaveBeenCalledWith([]);
      await expect(canvas.getByTestId("category-trigger")).toHaveFocus();
    });
  },
};

export const KeyboardFocusIsVisible: Story = {
  play: async ({ canvas, userEvent, step }) => {
    await step("The box around the search field shows a focus ring", async () => {
      const search = canvas.getByTestId("search-input");
      await userEvent.click(search);
      await expect(search).toHaveFocus();
      const box = search.closest("[data-lt-input-box]") as HTMLElement;
      await expect(getComputedStyle(box).outlineStyle).toBe("solid");
    });
    await step("So does the category button, reached with the keyboard", async () => {
      await userEvent.tab();
      const category = canvas.getByTestId("category-trigger");
      await expect(category).toHaveFocus();
      await expect(getComputedStyle(category).outlineStyle).toBe("solid");
    });
    await step("And the search field in its list", async () => {
      await userEvent.keyboard("{Enter}");
      const field = await within(document.body).findByTestId("category-input");
      await expect(field).toHaveFocus();
      await expect(getComputedStyle(field).outlineStyle).toBe("solid");
    });
  },
};

export const TabMovesPastTheCategoryField: Story = {
  play: async ({ canvas, userEvent, step }) => {
    const category = canvas.getByTestId("category-trigger");
    await step("Tab goes from the search field to the category button", async () => {
      canvas.getByTestId("search-input").focus();
      await userEvent.tab();
      await expect(category).toHaveFocus();
    });
    await step("And on past it, to the next control", async () => {
      await userEvent.tab();
      await expect(canvas.getByRole("button", { name: "Pause" })).toHaveFocus();
    });
    await step("Shift+Tab comes back through it to the search field", async () => {
      category.focus();
      await userEvent.tab({ shift: true });
      await expect(canvas.getByTestId("search-input")).toHaveFocus();
    });
  },
};

export const FitsOnTwoRows: Story = {
  args: { categoryFilter: ["app.auth"], filteredCount: 2, levelFilter: new Set(["error"]) },
  play: async ({ canvas, step }) => {
    await step("A picked category is listed after the field, on its row", async () => {
      const search = canvas.getByTestId("search-input").getBoundingClientRect();
      const trigger = canvas.getByTestId("category-trigger").getBoundingClientRect();
      const chip = canvas.getByRole("button", { name: "Remove app.auth" }).getBoundingClientRect();
      await expect(chip.left).toBeGreaterThan(trigger.right);
      await expect(chip.top).toBeLessThan(search.bottom);
      await expect(chip.bottom).toBeGreaterThan(search.top);
    });
    await step("With filters set the toolbar is still two rows", async () => {
      await expect(canvas.getByTestId("toolbar").clientHeight).toBeLessThanOrEqual(80);
    });
  },
};

export const NarrowToolbar: Story = {
  args: { categoryFilter: ["app.auth"], filteredCount: 2, levelFilter: new Set(["error"]) },
  decorators: [
    (Story) => (
      <div style={{ width: "360px" }}>
        <Story />
      </div>
    ),
  ],
  play: async ({ canvas, step }) => {
    await step("The panel's name is left out, and the levels' names are short", async () => {
      await expect(canvas.getByText("LOGTAPE")).not.toBeVisible();
      await expect(canvas.getByText("Error")).not.toBeVisible();
      await expect(canvas.getByTestId("level-toggle-error")).toHaveAccessibleName("ERR 1");
    });
    await step("Pause and Clear are their icons, and keep their names", async () => {
      const pause = canvas.getByRole("button", { name: "Pause" });
      await expect(pause.getBoundingClientRect().width).toBeLessThan(40);
      await expect(pause.getBoundingClientRect().width).toBeGreaterThanOrEqual(24);
      await expect(canvas.getByRole("button", { name: "Clear" })).toBeVisible();
    });
    await step("The rows wrap, and nothing is cut off", async () => {
      const toolbar = canvas.getByTestId("toolbar");
      const { right } = toolbar.getBoundingClientRect();
      await expect(toolbar.scrollWidth).toBeLessThanOrEqual(toolbar.clientWidth);
      for (const control of within(toolbar).getAllByRole("button")) {
        await expect(control.getBoundingClientRect().right).toBeLessThanOrEqual(right);
      }
    });
  },
};

export const PauseResume: Story = {
  play: async ({ canvas, userEvent, step, args }) => {
    await step("Click pause button", async () => {
      const pauseBtn = canvas.getByRole("button", { name: /Pause/u });
      await userEvent.click(pauseBtn);
      await expect(args.onPause).toHaveBeenCalledTimes(1);
    });
  },
};

export const Paused: Story = {
  args: { paused: true },
  play: async ({ canvas, userEvent, step, args }) => {
    await step("The button says so in the tone of a warning", async () => {
      const resume = canvas.getByRole("button", { name: "Resume" });
      await expect(resume).toHaveStyle({
        backgroundColor: palettes.dark.tone.yellow.bg,
        color: palettes.dark.tone.yellow.color,
      });
      await userEvent.click(resume);
      await expect(args.onResume).toHaveBeenCalledTimes(1);
    });
  },
};
