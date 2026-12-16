import { categoryLabel, formatDateTime, formatTime } from "./format";

describe("format", () => {
  it("shows milliseconds, so logs in the same second can be told apart", () => {
    const first = formatTime(new Date(2026, 0, 2, 3, 4, 5, 6).getTime());
    const second = formatTime(new Date(2026, 0, 2, 3, 4, 5, 789).getTime());

    expect(first).toMatch(/^03:04:05\D006$/u);
    expect(second).toMatch(/^03:04:05\D789$/u);
  });

  it("adds the date to the time in a record's detail", () => {
    const detail = formatDateTime(new Date(2026, 0, 2, 3, 4, 5, 6).getTime());

    expect(detail).toContain("2026");
    expect(detail).toMatch(/03:04:05\D006/u);
  });

  it("names the root logger's empty category", () => {
    expect(categoryLabel("")).toBe("(root)");
    expect(categoryLabel("app.db")).toBe("app.db");
  });
});
