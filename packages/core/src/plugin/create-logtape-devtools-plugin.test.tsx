import { isValidElement } from "react";
import { createLogStore } from "../store";
import { createLogTapeDevtoolsPlugin, readShellTheme } from "./create-logtape-devtools-plugin";

describe("readShellTheme", () => {
  it("reads the name TanStack Devtools 0.9 hands a plugin", () => {
    expect(readShellTheme("light")).toBe("light");
    expect(readShellTheme("dark")).toBe("dark");
  });

  it("reads the object TanStack Devtools 0.10 hands a plugin", () => {
    expect(readShellTheme({ theme: "light" })).toBe("light");
    expect(readShellTheme({ theme: "dark" })).toBe("dark");
  });

  it("is dark when the shell hands no theme it knows", () => {
    expect(readShellTheme(undefined)).toBe("dark");
    expect(readShellTheme(null)).toBe("dark");
    expect(readShellTheme({})).toBe("dark");
    expect(readShellTheme("sepia")).toBe("dark");
  });
});

describe("createLogTapeDevtoolsPlugin", () => {
  it("draws the panel in the theme the shell hands it", () => {
    const store = createLogStore();
    const plugin = createLogTapeDevtoolsPlugin({ store });
    const render = plugin.render as (element: HTMLElement, shell: unknown) => unknown;

    const panel = render(undefined as unknown as HTMLElement, { theme: "light" });

    expect(isValidElement(panel)).toBe(true);
    expect((panel as { props: { store: unknown; theme: string } }).props).toStrictEqual({
      store,
      theme: "light",
    });
  });
});
