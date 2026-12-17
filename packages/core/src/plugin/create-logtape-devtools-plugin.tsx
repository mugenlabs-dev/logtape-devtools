import type { TanStackDevtoolsReactPlugin } from "@tanstack/react-devtools";
import type { LogStore } from "../store";
import { defaultLogStore } from "../store";
import { LogTapeDevtoolsPlugin } from "./logtape-devtools-plugin";
import type { ThemeName } from "./theme";

export interface LogTapeDevtoolsPluginOptions {
  /** Whether to open the devtools panel by default. Default: true */
  defaultOpen?: boolean;
  /** Plugin display name. Default: "LogTape" */
  name?: string;
  /** Custom log store instance. Must match the store passed to createDevtoolsSink. */
  store?: LogStore;
}

/**
 * The theme TanStack Devtools hands a plugin when it draws it: the name itself
 * (0.9), or an object that holds it (0.10). Dark when it hands neither.
 */
export const readShellTheme = (shell: unknown): ThemeName => {
  const name =
    typeof shell === "object" && shell !== null ? (shell as { theme?: unknown }).theme : shell;
  return name === "light" ? "light" : "dark";
};

/**
 * Creates a TanStack DevTools plugin config object for LogTape.
 *
 * The panel is drawn in the theme of TanStack Devtools, light or dark, and
 * changes with it.
 *
 * Usage:
 * ```tsx
 * import { TanStackDevtools } from "@tanstack/react-devtools";
 * import { createLogTapeDevtoolsPlugin } from "@mugenlabs/logtape-devtools";
 *
 * <TanStackDevtools plugins={[createLogTapeDevtoolsPlugin()]} />
 * ```
 */
export const createLogTapeDevtoolsPlugin = (
  options?: LogTapeDevtoolsPluginOptions
): TanStackDevtoolsReactPlugin => ({
  defaultOpen: options?.defaultOpen ?? true,
  id: "logtape-devtools-plugin",
  name: options?.name ?? "LogTape",
  render: (_element: HTMLElement, shell: unknown) => (
    <LogTapeDevtoolsPlugin
      store={options?.store ?? defaultLogStore}
      theme={readShellTheme(shell)}
    />
  ),
});
