import type { DevtoolsLogRecord, LogLevel } from "../types";

export interface LogFilters {
  /** Category keys to show, e.g. `app.auth`. Empty shows every category. */
  categories: readonly string[];
  /** Levels to show. Empty shows every level. */
  levels: ReadonlySet<LogLevel>;
  /** Text to find in the message or the category, in any case. Empty matches every log. */
  search: string;
}

export function categoryKeyOf(record: DevtoolsLogRecord): string {
  return record.categoryKey ?? record.category.join(".");
}

/** The records that pass every filter, in the order they came. */
export function filterRecords(
  records: readonly DevtoolsLogRecord[],
  { categories, levels, search }: LogFilters
): DevtoolsLogRecord[] {
  const term = search.toLowerCase();
  return records.filter((r) => {
    if (levels.size > 0 && !levels.has(r.level)) {
      return false;
    }
    const categoryKey = categoryKeyOf(r);
    if (categories.length > 0 && !categories.includes(categoryKey)) {
      return false;
    }
    if (term) {
      const messageHaystack = r.messageSearchText ?? r.messageText.toLowerCase();
      if (!(messageHaystack.includes(term) || categoryKey.toLowerCase().includes(term))) {
        return false;
      }
    }
    return true;
  });
}
