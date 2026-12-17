import type { Meta, StoryObj } from "@storybook/react";
import { expect, fn, userEvent } from "storybook/test";
import {
  debugNoCaller,
  errorRecord,
  infoRecord,
  simpleInfoRecord,
  unknownLevelRecord,
} from "../__stories__/fixtures";
import { palettes, theme } from "../theme";
import { LogDetail } from "./log-detail";

const meta: Meta<typeof LogDetail> = {
  args: {
    onClose: fn(),
    record: infoRecord,
  },
  component: LogDetail,
  decorators: [
    (Story) => (
      <div
        data-lt-root=""
        style={{
          background: theme.colors.background,
          color: theme.colors.textPrimary,
          display: "flex",
          flexDirection: "column",
          fontFamily: theme.fontFamily.sans,
          fontSize: theme.fontSize.base,
          height: "272px",
          width: "460px",
        }}
      >
        <Story />
      </div>
    ),
  ],
  title: "Components/LogDetail",
};

export default meta;
type Story = StoryObj<typeof LogDetail>;

export const FullRecord: Story = {
  play: async ({ canvas, step }) => {
    await step("Verify all fields render", async () => {
      await canvas.findByTestId("log-detail");
      await expect(canvas.getByText("info")).toBeInTheDocument();
      await expect(canvas.getByText("app.auth")).toBeInTheDocument();
      await expect(canvas.getByText("auth.ts:88:12")).toBeInTheDocument();
      await expect(canvas.getByText("User john_doe logged in")).toBeInTheDocument();
    });
  },
};

export const WithCaller: Story = {
  args: { record: errorRecord },
  play: async ({ canvas, step }) => {
    await step("Verify caller renders", async () => {
      await expect(canvas.getByText("http.ts:201:5")).toBeInTheDocument();
    });
  },
};

export const WithoutProperties: Story = {
  args: { record: simpleInfoRecord },
  play: async ({ canvas, step }) => {
    await step("Verify no Data section when properties empty", async () => {
      await canvas.findByTestId("log-detail");
      await expect(canvas.getByText("Page loaded successfully")).toBeInTheDocument();
      // Data label should not be present when properties is empty
      const dataLabels = canvas.queryAllByText("Data");
      await expect(dataLabels).toHaveLength(0);
    });
  },
};

export const UnknownLevel: Story = {
  args: { record: unknownLevelRecord },
  play: async ({ canvas, step }) => {
    await step("Unknown levels render without throwing", async () => {
      const detail = await canvas.findByTestId("log-detail");
      await expect(canvas.getByText("hypothetical")).toBeInTheDocument();
      await expect(canvas.getByText("A future LogTape level")).toBeInTheDocument();
      await expect(canvas.getByTestId("log-detail-level")).toHaveStyle({
        backgroundColor: palettes.dark.tone.blue.bg,
      });
      await expect(detail).toBeVisible();
    });
  },
};

export const MinimalRecord: Story = {
  args: { record: debugNoCaller },
  play: async ({ canvas, step }) => {
    await step("Verify record without caller", async () => {
      await canvas.findByTestId("log-detail");
      await expect(canvas.getByText("debug")).toBeInTheDocument();
      await expect(canvas.getByText("app.db")).toBeInTheDocument();
      // No Caller row should appear
      const callerLabels = canvas.queryAllByText("Caller");
      await expect(callerLabels).toHaveLength(0);
    });
  },
};

export const Closes: Story = {
  play: async ({ args, canvas, step }) => {
    await step("The close button asks for the pane to be closed", async () => {
      await userEvent.click(canvas.getByRole("button", { name: "Close log details" }));
      await expect(args.onClose).toHaveBeenCalledTimes(1);
    });
  },
};

export const LongRecordScrollsFromTheKeyboard: Story = {
  args: {
    record: {
      ...errorRecord,
      properties: Object.fromEntries(
        Array.from({ length: 40 }, (_, index) => [`field${index}`, `value ${index}`])
      ),
    },
  },
  play: async ({ canvas, step }) => {
    await step("The record is taller than the pane, and the pane takes the focus", async () => {
      const body = canvas.getByRole("group", { name: "Log record" });
      await expect(body.scrollHeight).toBeGreaterThan(body.clientHeight);
      body.focus();
      await expect(body).toHaveFocus();
    });
  },
};
