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
      // Stands in for the panel's root, which the panel's stylesheet is scoped to.
      <div data-lt-root="" style={{ background: theme.colors.background, width: "200px" }}>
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
      await waitFor(() => expect(getComputedStyle(option).backgroundColor).toBe("rgb(42, 42, 42)"));
    });

    await step("The placeholder is as readable as the labels", async () => {
      const field = body.getByTestId("category-input");
      await expect(getComputedStyle(field, "::placeholder").color).toBe("rgb(153, 153, 153)");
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
    await step("Removing a chip moves focus to the category button", async () => {
      await userEvent.click(canvas.getByRole("button", { name: "Remove app.auth" }));
      await expect(args.onCategoryFilterChange).toHaveBeenCalledWith([]);
      await expect(canvas.getByTestId("category-trigger")).toHaveFocus();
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
    await step("And on past it, the last control in the toolbar", async () => {
      await userEvent.tab();
      await expect(category).not.toHaveFocus();
      await expect(canvas.getByTestId("toolbar").contains(document.activeElement)).toBe(false);
    });
    await step("Shift+Tab comes back through it to the search field", async () => {
      category.focus();
      await userEvent.tab({ shift: true });
      await expect(canvas.getByTestId("search-input")).toHaveFocus();
    });
  },
};

/** The height TanStack DevTools 0.10 gives a plugin's panel when the shell is at its default size. */
const SHELL_PANEL_HEIGHT = "272px";

export const FitsTheDevtoolsShell: Story = {
  args: { categoryFilter: ["app.auth"], filteredCount: 2, levelFilter: new Set(["error"]) },
  decorators: [
    (Story) => (
      <div style={{ height: SHELL_PANEL_HEIGHT }}>
        <Story />
      </div>
    ),
  ],
  play: async ({ canvas, step }) => {
    await step("Every control is in view without scrolling, with filters set", async () => {
      const toolbar = canvas.getByTestId("toolbar");
      await expect(toolbar.clientHeight).toBe(Number.parseInt(SHELL_PANEL_HEIGHT, 10));
      await expect(toolbar.scrollHeight).toBeLessThanOrEqual(toolbar.clientHeight);
    });
    await step("The picked category is listed last, under the search field", async () => {
      const search = canvas.getByTestId("search-input").getBoundingClientRect();
      const chip = canvas.getByRole("button", { name: "Remove app.auth" }).getBoundingClientRect();
      await expect(chip.top).toBeGreaterThan(search.bottom);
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
