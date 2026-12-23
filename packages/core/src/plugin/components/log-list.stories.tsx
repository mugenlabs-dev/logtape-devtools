import type { Meta, StoryObj } from "@storybook/react";
import type { ComponentProps } from "react";
import { useEffect, useState } from "react";
import { expect, fn, waitFor } from "storybook/test";
import type { DevtoolsLogRecord } from "../../types";
import { allLevelRecords, makeRecord } from "../__stories__/fixtures";
import { theme } from "../theme";
import { LogList } from "./log-list";

const numbered = (count: number, from = 1): DevtoolsLogRecord[] =>
  Array.from({ length: count }, (_, i) =>
    makeRecord({
      caller: "checkout-form.tsx:120:14",
      category: ["app", "checkout", "payments"],
      level: "info",
      messageText: `Log entry ${from + i}`,
    })
  );

type RecordsUpdate = (records: DevtoolsLogRecord[]) => DevtoolsLogRecord[];

// A play function changes the records through this. A button would do it too,
// but clicking it would take the focus the story is about.
let updateRecords: (update: RecordsUpdate) => void = () => undefined;

const LiveList = (props: ComponentProps<typeof LogList>) => {
  const [records, setRecords] = useState(props.records);
  useEffect(() => {
    updateRecords = setRecords;
  }, []);
  return <LogList {...props} records={records} />;
};

const meta: Meta<typeof LogList> = {
  args: {
    autoScroll: true,
    detailId: "story-detail",
    expandedId: null,
    onToggle: fn(),
  },
  component: LogList,
  decorators: [
    (Story) => (
      <div
        style={{
          background: theme.colors.background,
          display: "flex",
          flexDirection: "column",
          height: "400px",
          width: "100%",
        }}
      >
        <Story />
      </div>
    ),
  ],
  title: "Components/LogList",
};

export default meta;
type Story = StoryObj<typeof LogList>;

export const WithLogs: Story = {
  args: {
    records: allLevelRecords,
  },
  play: async ({ canvas, step }) => {
    await step("Verify log rows render", async () => {
      const rows = await canvas.findAllByTestId("log-row");
      await expect(rows).toHaveLength(6);
    });
  },
};

export const Empty: Story = {
  args: {
    records: [],
  },
  play: async ({ canvas, step }) => {
    await step("Verify empty state", async () => {
      await canvas.findByTestId("log-list-empty");
      await expect(canvas.getByText("No logs yet")).toBeInTheDocument();
    });
  },
};

export const EmptyBecauseOfFilters: Story = {
  args: {
    filtered: true,
    records: [],
  },
  play: async ({ canvas, step }) => {
    await step("Says the filters hide the logs, not that there are none", async () => {
      await canvas.findByTestId("log-list-empty");
      await expect(canvas.getByText("No logs match the filters")).toBeInTheDocument();
    });
  },
};

export const ManyLogs: Story = {
  args: {
    records: Array.from({ length: 50 }, (_, i) =>
      makeRecord({
        level: (["trace", "debug", "info", "warning", "error", "fatal"] as const)[i % 6],
        messageText: `Log entry ${i + 1}`,
      })
    ),
  },
  play: async ({ canvas, step }) => {
    await step("Only the visible window is rendered (virtualized)", async () => {
      const rows = await canvas.findAllByTestId("log-row");
      await expect(rows.length).toBeGreaterThan(0);
      await expect(rows.length).toBeLessThan(50);
    });
  },
};

export const NarrowList: Story = {
  args: {
    records: numbered(5),
  },
  decorators: [
    (Story) => (
      <div style={{ display: "flex", flex: 1, flexDirection: "column", width: "300px" }}>
        <Story />
      </div>
    ),
  ],
  play: async ({ canvas, step }) => {
    await step("The category and the message keep their room", async () => {
      const [message] = await canvas.findAllByTestId("log-row-message");
      const [category] = canvas.getAllByTestId("log-row-category");
      // The category here is longer than the list has room for: it is cut, not dropped.
      await expect(message.getBoundingClientRect().width).toBeGreaterThan(60);
      await expect(category.getBoundingClientRect().width).toBeGreaterThan(60);
    });
    await step("The time and the caller are left out", async () => {
      await expect(canvas.getAllByTestId("log-row-time")[0]).not.toBeVisible();
      await expect(canvas.getAllByTestId("log-row-caller")[0]).not.toBeVisible();
    });
  },
};

export const FocusedRowIsEvicted: Story = {
  args: {
    records: numbered(8),
  },
  play: async ({ canvas, step }) => {
    const [first] = await canvas.findAllByTestId("log-row");
    first.focus();
    await expect(first).toHaveFocus();

    await step("The focus moves to a row that is still there, not to the page", async () => {
      updateRecords((records) => records.slice(3));
      await waitFor(() => expect(first).not.toBeInTheDocument());
      await waitFor(() => expect(canvas.getAllByTestId("log-row")[0]).toHaveFocus());
    });
  },
  render: (args) => <LiveList {...args} />,
};

/** Lets the list hear about a scroll and draw what it brought into view. */
const frames = async (count: number) => {
  for (let i = 0; i < count; i += 1) {
    await new Promise(requestAnimationFrame);
  }
};

export const ScrollingBackToTheEndFollowsAgain: Story = {
  args: {
    records: numbered(30),
  },
  play: async ({ canvas, userEvent, step }) => {
    await canvas.findByText("Log entry 30");
    const list = canvas.getByTestId("log-list");

    await step("Scroll up, then put the keyboard on a row", async () => {
      // The list may still be settling at its end, so scroll until it stays up.
      await waitFor(async () => {
        list.scrollTop = 100;
        await frames(5);
        await expect(list.scrollTop).toBe(100);
      });
      await userEvent.keyboard("{Shift}");
      const [row] = canvas.getAllByTestId("log-row").slice(-1);
      row.focus({ preventScroll: true });
      await expect(row.matches(":focus-visible")).toBe(true);
    });

    await step("Scroll back to the end, and new logs still wait", async () => {
      list.scrollTop = list.scrollHeight;
      await frames(5);
      updateRecords((records) => [...records, ...numbered(40, 31)]);
      await canvas.findByText("Log entry 35");
      // The row is there before the list has decided whether to follow it.
      await frames(5);
      await expect(canvas.queryByText("Log entry 70")).not.toBeInTheDocument();
    });

    await step("The list catches up once the focus leaves it", async () => {
      (document.activeElement as HTMLElement).blur();
      await canvas.findByText("Log entry 70");
    });
  },
  render: (args) => <LiveList {...args} />,
};

export const KeyboardFocusHoldsTheList: Story = {
  args: {
    records: numbered(30),
  },
  play: async ({ canvas, userEvent, step }) => {
    // The list starts at its newest record. Shift+Tab from the page lands on it.
    const last = (await canvas.findByText("Log entry 30")).closest("button") as HTMLElement;
    await userEvent.tab({ shift: true });
    await expect(last).toHaveFocus();

    await step("New logs wait below while the keyboard is on a row", async () => {
      updateRecords((records) => [...records, ...numbered(40, 31)]);
      await canvas.findByText("Log entry 35");
      await expect(last).toHaveFocus();
      await expect(canvas.queryByText("Log entry 70")).not.toBeInTheDocument();
    });

    await step("The list catches up once the focus leaves it", async () => {
      last.blur();
      await canvas.findByText("Log entry 70");
    });
  },
  render: (args) => <LiveList {...args} />,
};
