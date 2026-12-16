import type { Meta, StoryObj } from "@storybook/react";
import { expect, fn, waitFor, within } from "storybook/test";
import { theme } from "../theme";
import { Toolbar } from "./toolbar";

const meta: Meta<typeof Toolbar> = {
  args: {
    categories: ["app", "app.auth", "app.db", "lib.http"],
    categoryFilter: [],
    filteredCount: 5,
    levelFilter: new Set(),
    onCategoryFilterChange: fn(),
    onClear: fn(),
    onLevelFilterChange: fn(),
    onPause: fn(),
    onResume: fn(),
    onSearchTextChange: fn(),
    paused: false,
    totalCount: 5,
  },
  component: Toolbar,
  decorators: [
    (Story) => (
      <div style={{ background: theme.colors.background, width: "200px" }}>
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
      await expect(canvas.getByText("5")).toBeInTheDocument();
      await expect(canvas.getByText("logs")).toBeInTheDocument();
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
    await step("Verify category combobox renders", async () => {
      const categoryInput = canvas.getByTestId("category-input");
      await expect(categoryInput).toBeInTheDocument();
      await expect(categoryInput.getAttribute("placeholder")).toBe("Category…");
    });
  },
};

export const NoCategories: Story = {
  args: { categories: [] },
  play: async ({ canvas, step }) => {
    await step("Says there are none yet, at full strength", async () => {
      const placeholder = canvas.getByTestId("category-input");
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
    await step("Each chip's remove button is named after its category", async () => {
      await expect(canvas.getByRole("button", { name: "Remove app.auth" })).toBeInTheDocument();
      // The root logger has no category.
      await expect(canvas.getByRole("button", { name: "Remove (root)" })).toBeInTheDocument();
    });
    await step("The level toggles are a named group", async () => {
      const group = canvas.getByRole("group", { name: "Levels" });
      await expect(within(group).getByRole("button", { name: "ERR" })).toHaveAttribute(
        "aria-pressed",
        "true"
      );
      await expect(within(group).getByRole("button", { name: "DBG" })).toHaveAttribute(
        "aria-pressed",
        "false"
      );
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
    await step("Removing a chip moves focus to the category field", async () => {
      await userEvent.click(canvas.getByRole("button", { name: "Remove app.auth" }));
      await expect(args.onCategoryFilterChange).toHaveBeenCalledWith([]);
      await expect(canvas.getByTestId("category-input")).toHaveFocus();
    });
  },
};

export const KeyboardFocusIsVisible: Story = {
  play: async ({ canvas, userEvent, step }) => {
    await step("The search field shows a focus ring", async () => {
      const search = canvas.getByTestId("search-input");
      await userEvent.click(search);
      await expect(search).toHaveFocus();
      await expect(getComputedStyle(search).outlineStyle).toBe("solid");
    });
    await step("The category field shows it on the box around it", async () => {
      const category = canvas.getByTestId("category-input");
      // Focused without a click, which would open the list of categories.
      category.focus();
      await expect(category).toHaveFocus();
      const box = category.closest("[data-lt-input-box]") as HTMLElement;
      await expect(getComputedStyle(box).outlineStyle).toBe("solid");
    });
  },
};

export const TabMovesPastTheCategoryField: Story = {
  play: async ({ canvas, userEvent, step }) => {
    await step("Tab goes from the category field to the search field", async () => {
      canvas.getByTestId("category-input").focus();
      await userEvent.tab();
      await expect(canvas.getByTestId("search-input")).toHaveFocus();
    });
  },
};

// While the list is open Base UI hides the rest of the page from assistive
// technology, as it does for every combobox whose field sits outside the list.
// What the panel owes is that leaving the field ends that.
export const TabClosesTheCategoryList: Story = {
  play: async ({ canvas, userEvent, step }) => {
    const input = canvas.getByTestId("category-input");

    await step("The list opens", async () => {
      await userEvent.click(input);
      await within(document.body).findByRole("listbox");
    });

    await step("Tab closes it, and nothing is left hidden", async () => {
      await userEvent.tab();
      await expect(canvas.getByTestId("search-input")).toHaveFocus();
      await waitFor(() =>
        expect(within(document.body).queryByRole("listbox")).not.toBeInTheDocument()
      );
      await expect(canvas.getByTestId("search-input").closest('[aria-hidden="true"]')).toBeNull();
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
