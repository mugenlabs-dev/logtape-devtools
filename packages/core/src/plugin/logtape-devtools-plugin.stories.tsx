import type { Meta, StoryObj } from "@storybook/react";
import { expect, waitFor, within } from "storybook/test";
import { getActiveStoryStore, withLogStore, withPluginContainer } from "./__stories__/decorators";
import { allLevelRecords, makeRecord, typicalRecords } from "./__stories__/fixtures";
import { LogTapeDevtoolsPlugin } from "./logtape-devtools-plugin";
import { palettes } from "./theme";

const meta: Meta<typeof LogTapeDevtoolsPlugin> = {
  component: LogTapeDevtoolsPlugin,
  decorators: [withPluginContainer],
  title: "Plugin/LogTapeDevtoolsPlugin",
};

export default meta;
type Story = StoryObj<typeof LogTapeDevtoolsPlugin>;

export const Default: Story = {
  decorators: [withLogStore(typicalRecords)],
  play: async ({ canvas, step }) => {
    await step("Verify initial render shows logs", async () => {
      await canvas.findByTestId("log-list");
      await canvas.findByTestId("toolbar");
      const rows = await canvas.findAllByTestId("log-row");
      await expect(rows.length).toBe(typicalRecords.length);
    });
    await step("Log count is displayed", async () => {
      await expect(canvas.getByTestId("log-count")).toHaveTextContent(
        `${typicalRecords.length} logs`
      );
    });
    await step("The panel is dark unless it is handed a theme", async () => {
      const panel = canvas.getByTestId("logtape-devtools-panel");
      await expect(panel).toHaveAttribute("data-lt-theme", "dark");
      await expect(panel).toHaveStyle({ backgroundColor: palettes.dark.background });
    });
  },
};

export const LightTheme: Story = {
  args: { theme: "light" },
  decorators: [withLogStore(allLevelRecords)],
  play: async ({ canvas, userEvent, step }) => {
    await step("The panel is drawn in the light palette", async () => {
      const panel = canvas.getByTestId("logtape-devtools-panel");
      await expect(panel).toHaveAttribute("data-lt-theme", "light");
      await expect(panel).toHaveStyle({
        backgroundColor: palettes.light.background,
        colorScheme: "light",
      });
    });
    await step("So is the category list, which is drawn outside the panel", async () => {
      await userEvent.click(canvas.getByTestId("category-trigger"));
      const body = within(document.body);
      const popup = (await body.findByRole("listbox")).closest("[data-lt-popup]") as HTMLElement;
      await expect(popup).toHaveAttribute("data-lt-theme", "light");
      await expect(popup).toHaveStyle({ backgroundColor: palettes.light.surface });
    });
  },
};

export const EmptyState: Story = {
  decorators: [withLogStore([])],
  name: "Empty (No Logs)",
  play: async ({ canvas, step }) => {
    await step("Verify empty state", async () => {
      await canvas.findByTestId("log-list-empty");
      await expect(canvas.getByText("No logs yet")).toBeInTheDocument();
    });
  },
};

export const AllLevels: Story = {
  decorators: [withLogStore(allLevelRecords)],
  name: "All Log Levels",
  play: async ({ canvas, step }) => {
    await step("Verify all level badges appear", async () => {
      // Use getAllByText since level text appears in both toolbar toggles and row badges
      await expect(canvas.getAllByText("TRC").length).toBeGreaterThan(0);
      await expect(canvas.getAllByText("DBG").length).toBeGreaterThan(0);
      await expect(canvas.getAllByText("INF").length).toBeGreaterThan(0);
      await expect(canvas.getAllByText("WRN").length).toBeGreaterThan(0);
      await expect(canvas.getAllByText("ERR").length).toBeGreaterThan(0);
      await expect(canvas.getAllByText("FTL").length).toBeGreaterThan(0);
    });
  },
};

export const PauseResume: Story = {
  decorators: [withLogStore(typicalRecords)],
  play: async ({ canvas, userEvent, step }) => {
    await step("Pause logs", async () => {
      const pauseBtn = canvas.getByRole("button", { name: /Pause/u });
      await userEvent.click(pauseBtn);
      await expect(canvas.getByRole("button", { name: /Resume/u })).toBeInTheDocument();
    });
    await step("Emit while paused does not change visible rows", async () => {
      const before = canvas.getAllByTestId("log-row").length;
      getActiveStoryStore().addRecord(
        makeRecord({
          category: ["pause", "test"],
          level: "info",
          messageText: "emitted-while-paused-unique",
        })
      );
      // Store notifies on a microtask; the paused panel must ignore it.
      await new Promise((resolve) => setTimeout(resolve, 50));
      await expect(canvas.getAllByTestId("log-row")).toHaveLength(before);
      await expect(canvas.queryByText("emitted-while-paused-unique")).not.toBeInTheDocument();
    });
    await step("Paused panel still counts as a listener, so callers are captured", async () => {
      await expect(getActiveStoryStore().hasListeners()).toBe(true);
    });
    await step("Resume shows logs emitted while paused", async () => {
      const resumeBtn = canvas.getByRole("button", { name: /Resume/u });
      await userEvent.click(resumeBtn);
      await expect(canvas.getByRole("button", { name: /Pause/u })).toBeInTheDocument();
      await waitFor(() => {
        expect(canvas.getByText("emitted-while-paused-unique")).toBeInTheDocument();
      });
    });
  },
};

export const ClearLogs: Story = {
  decorators: [withLogStore(typicalRecords)],
  play: async ({ canvas, userEvent, step }) => {
    await step("Clear all logs", async () => {
      const rows = await canvas.findAllByTestId("log-row");
      await expect(rows.length).toBeGreaterThan(0);
      const clearBtn = canvas.getByRole("button", { name: /Clear/u });
      await userEvent.click(clearBtn);
      await waitFor(() => {
        expect(canvas.getByText("No logs yet")).toBeInTheDocument();
      });
    });
  },
};

export const ClearKeepsCategoryFilter: Story = {
  decorators: [withLogStore(typicalRecords)],
  name: "Clear Keeps Category Filter Visible",
  play: async ({ canvas, userEvent, step }) => {
    await step("Select a category", async () => {
      const body = within(document.body);
      await userEvent.click(canvas.getByTestId("category-trigger"));
      await userEvent.type(await body.findByTestId("category-input"), "lib.http");
      await userEvent.click(await body.findByRole("option", { name: "lib.http" }));
      await expect(canvas.getByTitle("Remove lib.http")).toBeInTheDocument();
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(body.queryByRole("option")).not.toBeInTheDocument());
    });
    await step("Clear keeps the active filter's chip", async () => {
      await userEvent.click(canvas.getByRole("button", { name: /Clear/u }));
      await waitFor(() => {
        expect(canvas.getByText("No logs yet")).toBeInTheDocument();
      });
      await expect(canvas.getByTitle("Remove lib.http")).toBeInTheDocument();
    });
    await step("The chip can still be removed, and focus stays in the panel", async () => {
      await userEvent.click(canvas.getByTitle("Remove lib.http"));
      await expect(canvas.queryByTitle("Remove lib.http")).not.toBeInTheDocument();
      await expect(canvas.getByTestId("category-trigger")).toHaveFocus();
    });
  },
};

export const FilterByLevel: Story = {
  decorators: [withLogStore(allLevelRecords)],
  play: async ({ canvas, userEvent, step }) => {
    await step("Each level counts its logs", async () => {
      await canvas.findAllByTestId("log-row");
      await expect(canvas.getByTestId("level-count-error")).toHaveTextContent("1");
    });
    await step("Filter to errors only", async () => {
      const errToggle = canvas.getByTestId("level-toggle-error");
      await userEvent.click(errToggle);
      await waitFor(() => {
        expect(canvas.getAllByTestId("log-row")).toHaveLength(1);
      });
      await expect(canvas.getAllByText("ERR").length).toBeGreaterThan(0);
    });
    await step("The counts are of all the logs, not of the ones shown", async () => {
      await expect(canvas.getByTestId("level-count-info")).toHaveTextContent("1");
      await expect(canvas.getByTestId("log-count")).toHaveTextContent(
        `1 / ${allLevelRecords.length} logs`
      );
    });
  },
};

export const Paused: Story = {
  decorators: [withLogStore(typicalRecords)],
  play: async ({ canvas, userEvent, step }) => {
    await step("Pause, and stay paused", async () => {
      await userEvent.click(canvas.getByRole("button", { name: /Pause/u }));
      await expect(canvas.getByRole("button", { name: /Resume/u })).toBeInTheDocument();
    });
  },
};

export const SearchWithNoMatches: Story = {
  decorators: [withLogStore(typicalRecords)],
  play: async ({ canvas, userEvent, step }) => {
    await step("Says the filters hide the logs", async () => {
      await userEvent.type(canvas.getByTestId("search-input"), "no-log-says-this");
      await waitFor(() => {
        expect(canvas.getByText("No logs match the filters")).toBeInTheDocument();
      });
    });
    await step("Announces how many logs are left", async () => {
      await expect(canvas.getByRole("status")).toHaveTextContent(
        `0 of ${typicalRecords.length} logs match`
      );
    });
    await step("A log that arrives does not announce again", async () => {
      getActiveStoryStore().addRecord(makeRecord({ level: "info", messageText: "one more" }));
      await new Promise((resolve) => setTimeout(resolve, 50));
      await expect(canvas.getByRole("status")).toHaveTextContent(
        `0 of ${typicalRecords.length} logs match`
      );
    });
  },
};

export const DetailPane: Story = {
  decorators: [withLogStore(typicalRecords)],
  play: async ({ canvas, userEvent, step }) => {
    const [first, second] = await canvas.findAllByTestId("log-row");

    await step("A row opens its record in the pane beside the list", async () => {
      await userEvent.click(first);
      const detail = await canvas.findByTestId("log-detail");
      await expect(first).toHaveAttribute("aria-expanded", "true");
      await expect(first).toHaveAttribute("aria-controls", detail.id);
      // The background fades in over 0.1s.
      await waitFor(() =>
        expect(first).toHaveStyle({ backgroundColor: palettes.dark.surfaceSelected })
      );
      await expect(canvas.getByTestId("log-list")).toBeVisible();
      await expect(detail.getBoundingClientRect().left).toBeGreaterThanOrEqual(
        canvas.getByTestId("log-list").getBoundingClientRect().right
      );
    });

    await step("Another row takes the pane over", async () => {
      await userEvent.click(second);
      await expect(first).toHaveAttribute("aria-expanded", "false");
      await expect(second).toHaveAttribute("aria-expanded", "true");
      await expect(canvas.getAllByTestId("log-detail")).toHaveLength(1);
    });

    await step("And stays open, the state this story is checked in", async () => {
      await expect(canvas.getByRole("region", { name: "Log details" })).toBeVisible();
    });
  },
};

export const ClosingTheDetailKeepsFocus: Story = {
  decorators: [withLogStore(typicalRecords)],
  play: async ({ canvas, userEvent, step }) => {
    const [, row] = await canvas.findAllByTestId("log-row");

    await step("The close button gives the focus back to the row", async () => {
      await userEvent.click(row);
      await userEvent.click(await canvas.findByRole("button", { name: "Close log details" }));
      await expect(canvas.queryByTestId("log-detail")).not.toBeInTheDocument();
      await waitFor(() => expect(row).toHaveFocus());
      await expect(row).toHaveAttribute("aria-expanded", "false");
    });

    await step("The row closes its own pane too", async () => {
      await userEvent.click(row);
      await canvas.findByTestId("log-detail");
      await userEvent.click(row);
      await expect(canvas.queryByTestId("log-detail")).not.toBeInTheDocument();
    });
  },
};

export const DetailStaysWhenFilteredOut: Story = {
  decorators: [withLogStore(allLevelRecords)],
  play: async ({ canvas, userEvent, step }) => {
    const message = allLevelRecords.find((record) => record.level === "info")?.messageText ?? "";

    await step("A filter that hides the open record's row leaves the pane open", async () => {
      const list = within(await canvas.findByTestId("log-list"));
      await userEvent.click((await list.findByText("INF")).closest("button") as HTMLElement);
      await canvas.findByTestId("log-detail");
      await userEvent.click(canvas.getByTestId("level-toggle-error"));
      await waitFor(() => expect(canvas.getAllByTestId("log-row")).toHaveLength(1));
      await expect(canvas.getByTestId("log-detail")).toHaveTextContent(message);
      await expect(canvas.getByTestId("log-row")).toHaveAttribute("aria-expanded", "false");
    });

    await step("Closed, it stays closed when its row is back", async () => {
      await userEvent.click(canvas.getByRole("button", { name: "Close log details" }));
      await waitFor(() => expect(canvas.getByTestId("log-row")).toHaveFocus());
      await userEvent.click(canvas.getByTestId("level-toggle-error"));
      await waitFor(() =>
        expect(canvas.getAllByTestId("log-row")).toHaveLength(allLevelRecords.length)
      );
      await expect(canvas.queryByTestId("log-detail")).not.toBeInTheDocument();
    });

    await step("Opened and filtered out again, the state this story is checked in", async () => {
      const list = within(canvas.getByTestId("log-list"));
      await userEvent.click(list.getByText("INF").closest("button") as HTMLElement);
      await userEvent.click(canvas.getByTestId("level-toggle-error"));
      await waitFor(() => expect(canvas.getAllByTestId("log-row")).toHaveLength(1));
      await expect(canvas.getByTestId("log-detail")).toBeVisible();
    });
  },
};

export const DetailStaysWhenEvicted: Story = {
  decorators: [withLogStore(typicalRecords)],
  play: async ({ canvas, userEvent, step }) => {
    await step("The store drops the open record, and the pane keeps it", async () => {
      const [row] = await canvas.findAllByTestId("log-row");
      await userEvent.click(row);
      const store = getActiveStoryStore();
      const [opened] = store.getSnapshot();
      store.setMaxSize(1);
      await waitFor(() => expect(canvas.getAllByTestId("log-row")).toHaveLength(1));
      await expect(store.getSnapshot()).not.toContain(opened);
      await expect(canvas.getByTestId("log-detail")).toHaveTextContent(opened.messageText);
    });
  },
};

export const ClosingTheDetailWithNoRows: Story = {
  decorators: [withLogStore(typicalRecords)],
  play: async ({ canvas, userEvent, step }) => {
    const search = canvas.getByTestId("search-input");

    await step("A search that matches nothing leaves the pane open", async () => {
      await userEvent.click((await canvas.findAllByTestId("log-row"))[0]);
      await userEvent.type(search, "no-such-log");
      await canvas.findByTestId("log-list-empty");
      await expect(canvas.getByTestId("log-detail")).toBeVisible();
    });

    await step("With no row to go to, the focus goes to the search field", async () => {
      await userEvent.click(canvas.getByRole("button", { name: "Close log details" }));
      await expect(canvas.queryByTestId("log-detail")).not.toBeInTheDocument();
      await waitFor(() => expect(search).toHaveFocus());
    });
  },
};

export const ClearClosesTheDetail: Story = {
  decorators: [withLogStore(typicalRecords)],
  play: async ({ canvas, userEvent, step }) => {
    await step("Clearing the logs takes the open record with them", async () => {
      await userEvent.click((await canvas.findAllByTestId("log-row"))[0]);
      await canvas.findByTestId("log-detail");
      await userEvent.click(canvas.getByRole("button", { name: "Clear" }));
      await waitFor(() => expect(canvas.getByText("No logs yet")).toBeInTheDocument());
      await expect(canvas.queryByTestId("log-detail")).not.toBeInTheDocument();
    });
  },
};

/** Narrower than this and the list and the detail take turns. */
const NARROW_PANEL_WIDTH = "400px";

export const NarrowPanel: Story = {
  decorators: [
    (Story) => (
      <div style={{ height: "100%", width: NARROW_PANEL_WIDTH }}>
        <Story />
      </div>
    ),
    withLogStore(typicalRecords),
  ],
  play: async ({ canvas, userEvent, step }) => {
    const search = canvas.getByTestId("search-input");

    await step("The controls are compact, and leave the panel to the logs", async () => {
      await canvas.findAllByTestId("log-row");
      await expect(canvas.getByText("LOGTAPE")).not.toBeVisible();
      await expect(canvas.getByTestId("toolbar").clientHeight).toBeLessThanOrEqual(120);
    });

    await step("A row's record takes the list's place", async () => {
      await userEvent.type(search, "a");
      await userEvent.click((await canvas.findAllByTestId("log-row"))[0]);
      const detail = await canvas.findByTestId("log-detail");
      await expect(canvas.getByTestId("toolbar")).not.toBeVisible();
      const panel = canvas.getByTestId("logtape-devtools-panel").getBoundingClientRect();
      await expect(detail.getBoundingClientRect().width).toBe(panel.width);
    });

    await step("The way back is named, and stays in view", async () => {
      await expect(canvas.getByRole("button", { name: "Logs" })).toBeVisible();
    });
  },
};

export const NarrowPanelBackToTheList: Story = {
  decorators: NarrowPanel.decorators,
  play: async ({ canvas, userEvent, step }) => {
    const search = canvas.getByTestId("search-input");
    await userEvent.type(search, "a");
    const [row] = await canvas.findAllByTestId("log-row");
    const record = row.dataset.ltRecord;
    await userEvent.click(row);
    await canvas.findByTestId("log-detail");

    await step("Back brings the list back as it was left", async () => {
      await userEvent.click(canvas.getByTestId("back-to-list"));
      await expect(canvas.queryByTestId("log-detail")).not.toBeInTheDocument();
      await expect(canvas.getByTestId("toolbar")).toBeVisible();
      await expect(search).toHaveValue("a");
    });

    await step("And the focus is on the row that was open", async () => {
      await waitFor(() => expect(document.activeElement).toHaveAttribute("data-lt-record", record));
    });
  },
};

export const NarrowPanelBackLeavesTheFocusAlone: Story = {
  decorators: NarrowPanel.decorators,
  play: async ({ canvas, userEvent, step }) => {
    const search = canvas.getByTestId("search-input");
    // The panel finds out how wide it is after its first render.
    await waitFor(() =>
      expect(canvas.getByTestId("logtape-devtools-panel")).toHaveStyle({ flexDirection: "column" })
    );
    const [row] = await canvas.findAllByTestId("log-row");
    const record = row.dataset.ltRecord;
    await userEvent.click(row);
    await canvas.findByTestId("log-detail");

    await step("Back focuses the row once the list has drawn it", async () => {
      await userEvent.click(canvas.getByTestId("back-to-list"));
      await waitFor(() => expect(document.activeElement).toHaveAttribute("data-lt-record", record));
    });

    await step("A focus the user moves right after Back stays there", async () => {
      await userEvent.click((await canvas.findAllByTestId("log-row"))[0]);
      canvas.getByTestId("back-to-list").click();
      await waitFor(() => expect(search).toBeVisible());
      search.focus();
      getActiveStoryStore().addRecord(makeRecord({ level: "info", messageText: "arrives later" }));
      await canvas.findByText("arrives later");
      await expect(search).toHaveFocus();
    });
  },
};

/** The height TanStack DevTools 0.10 gives a plugin's panel when the shell is at its default size. */
const SHELL_PANEL_HEIGHT = "272px";

export const FitsTheDevtoolsShell: Story = {
  decorators: [
    (Story) => (
      <div style={{ height: SHELL_PANEL_HEIGHT }}>
        <Story />
      </div>
    ),
    withLogStore(typicalRecords),
  ],
  play: async ({ canvas, userEvent, step }) => {
    const body = within(document.body);

    await step("With a level and a category picked, and a record open", async () => {
      await userEvent.click(canvas.getByTestId("level-toggle-info"));
      await userEvent.click(canvas.getByTestId("category-trigger"));
      await userEvent.click((await body.findAllByRole("option"))[0]);
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(body.queryByRole("option")).not.toBeInTheDocument());
      await userEvent.click(canvas.getByTestId("level-toggle-info"));
      await userEvent.click((await canvas.findAllByTestId("log-row"))[0]);
      await canvas.findByTestId("log-detail");
    });

    await step("The panel is the height the shell gives it", async () => {
      const panel = canvas.getByTestId("logtape-devtools-panel");
      await expect(panel.clientHeight).toBe(Number.parseInt(SHELL_PANEL_HEIGHT, 10));
      await expect(panel.scrollHeight).toBeLessThanOrEqual(panel.clientHeight);
    });

    await step("The two rows of controls leave most of it to the logs", async () => {
      await expect(canvas.getByTestId("toolbar").clientHeight).toBeLessThanOrEqual(80);
      await expect(canvas.getByTestId("log-list").clientHeight).toBeGreaterThanOrEqual(190);
    });

    await step("The pane is as tall as the panel, and scrolls inside it", async () => {
      const detail = canvas.getByTestId("log-detail");
      await expect(detail.clientHeight).toBe(Number.parseInt(SHELL_PANEL_HEIGHT, 10));
    });
  },
};

const longData = Object.fromEntries(
  Array.from({ length: 40 }, (_, index) => [`field${index}`, `value ${index}`])
);

export const DetailWithLongData: Story = {
  decorators: [
    withLogStore([
      makeRecord({
        category: ["app", "db"],
        level: "error",
        messageText: "Query failed",
        properties: {
          ...longData,
          error: Object.assign(new Error("connection reset"), { code: "ECONNRESET" }),
        },
      }),
    ]),
  ],
  play: async ({ canvas, userEvent, step }) => {
    await step("Open the row", async () => {
      await userEvent.click(await canvas.findByTestId("log-row"));
      await canvas.findByTestId("log-detail");
    });
    await step("The record scrolls, and the keyboard can reach it", async () => {
      const record = canvas.getByRole("group", { name: "Log record" });
      await expect(record.scrollHeight).toBeGreaterThan(record.clientHeight);
      record.focus();
      await expect(record).toHaveFocus();
    });
    await step("An error keeps its own fields", async () => {
      await expect(canvas.getByTestId("log-detail-data")).toHaveTextContent("ECONNRESET");
    });
  },
};

export const RootCategory: Story = {
  decorators: [
    withLogStore([
      makeRecord({ category: [], level: "info", messageText: "From the root logger" }),
    ]),
  ],
  play: async ({ canvas, userEvent, step }) => {
    await step("The row names the root logger", async () => {
      const row = await canvas.findByTestId("log-row");
      await expect(within(row).getByText("(root)")).toBeInTheDocument();
    });
    await step("So does its category option", async () => {
      await userEvent.click(canvas.getByTestId("category-trigger"));
      const body = within(document.body);
      await userEvent.click(await body.findByRole("option", { name: "(root)" }));
      await expect(canvas.getByRole("button", { name: "Remove (root)" })).toBeInTheDocument();
      await expect(canvas.getAllByTestId("log-row")).toHaveLength(1);
      await userEvent.keyboard("{Escape}");
      await waitFor(() => expect(body.queryByRole("option")).not.toBeInTheDocument());
    });
  },
};
