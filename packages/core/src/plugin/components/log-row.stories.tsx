import type { Meta, StoryObj } from "@storybook/react";
import { expect, fn, userEvent } from "storybook/test";
import { errorRecord, infoRecord, simpleInfoRecord } from "../__stories__/fixtures";
import { palettes, theme } from "../theme";
import { LogRow } from "./log-row";

const DETAIL_ID = "story-detail";

const meta: Meta<typeof LogRow> = {
  args: {
    detailId: DETAIL_ID,
    onToggle: fn(),
    record: infoRecord,
    selected: false,
  },
  component: LogRow,
  decorators: [
    (Story) => (
      <div data-lt-root="" style={{ background: theme.colors.background, width: "100%" }}>
        <Story />
        {/* Stands in for the detail pane, which the open row names. */}
        <div id={DETAIL_ID} />
      </div>
    ),
  ],
  title: "Components/LogRow",
};

export default meta;
type Story = StoryObj<typeof LogRow>;

export const Closed: Story = {
  play: async ({ args, canvas, step }) => {
    await step("Verify the row", async () => {
      const row = await canvas.findByTestId("log-row");
      await expect(row).toBeInTheDocument();
      await expect(canvas.getByText("INF")).toBeInTheDocument();
      await expect(canvas.getByText("app.auth")).toBeInTheDocument();
      await expect(canvas.getByText("User john_doe logged in")).toBeInTheDocument();
    });
    await step("A closed row names no detail, because there is none", async () => {
      await expect(canvas.getByTestId("log-row")).not.toHaveAttribute("aria-controls");
      await expect(canvas.getByTestId("log-row")).toHaveAttribute("aria-expanded", "false");
    });
    await step("Clicking it asks for its record", async () => {
      await userEvent.click(canvas.getByTestId("log-row"));
      await expect(args.onToggle).toHaveBeenCalledWith(infoRecord.id);
    });
  },
};

export const Selected: Story = {
  args: {
    selected: true,
  },
  play: async ({ args, canvas, step }) => {
    await step("The open row names the detail pane and is marked", async () => {
      const row = canvas.getByTestId("log-row");
      await expect(row).toHaveAttribute("aria-controls", DETAIL_ID);
      await expect(row).toHaveAttribute("aria-expanded", "true");
      await expect(row).toHaveStyle({ backgroundColor: palettes.dark.surfaceSelected });
    });
    await step("Clicking it again closes the detail", async () => {
      await userEvent.click(canvas.getByTestId("log-row"));
      await expect(args.onToggle).toHaveBeenCalledWith(null);
    });
  },
};

export const WithCaller: Story = {
  play: async ({ canvas, step }) => {
    await step("Verify caller is shown", async () => {
      await expect(canvas.getByTestId("log-row-caller")).toHaveTextContent("auth.ts:88:12");
    });
  },
};

export const WithoutCaller: Story = {
  args: {
    record: simpleInfoRecord,
  },
  play: async ({ canvas, step }) => {
    await step("Verify no caller when absent", async () => {
      await canvas.findByTestId("log-row");
      await expect(canvas.queryByTestId("log-row-caller")).not.toBeInTheDocument();
    });
  },
};

export const ErrorLevel: Story = {
  args: {
    record: errorRecord,
  },
  play: async ({ canvas, step }) => {
    await step("Verify error level cell", async () => {
      await expect(canvas.getByText("ERR")).toBeInTheDocument();
      await expect(canvas.getByText("lib.http")).toBeInTheDocument();
    });
  },
};
