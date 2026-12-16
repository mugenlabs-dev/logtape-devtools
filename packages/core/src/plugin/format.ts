// Built once: constructing an Intl formatter per row per render is measurably slow.
let timeFormatter: Intl.DateTimeFormat | undefined;
let dateTimeFormatter: Intl.DateTimeFormat | undefined;

const TIME = {
  fractionalSecondDigits: 3,
  hour: "2-digit",
  hour12: false,
  minute: "2-digit",
  second: "2-digit",
} as const;

/** Formats a timestamp as a 24-hour `HH:MM:SS.mmm` local time string. */
export function formatTime(ts: number): string {
  timeFormatter ??= new Intl.DateTimeFormat(undefined, TIME);
  return timeFormatter.format(new Date(ts));
}

/** The local date and the `HH:MM:SS.mmm` time, for a record's detail. */
export function formatDateTime(ts: number): string {
  dateTimeFormatter ??= new Intl.DateTimeFormat(undefined, {
    ...TIME,
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
  return dateTimeFormatter.format(new Date(ts));
}

/** What a category key is shown as. The root logger has no category, so its key is empty. */
export function categoryLabel(categoryKey: string): string {
  return categoryKey === "" ? "(root)" : categoryKey;
}
