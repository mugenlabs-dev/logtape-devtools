import { LOG_LEVELS } from "../types";
import type { Palette } from "./theme";
import { getLevelColors, palettes, theme, themeVariables } from "./theme";

type Rgb = [number, number, number];

/** A `#rrggbb` colour as linear light. */
const hexToLinear = (token: string): Rgb => {
  if (!/^#[\da-f]{6}$/u.test(token)) {
    throw new Error(`Not a #rrggbb colour: ${token}`);
  }
  return [1, 3, 5].map((start) => {
    const byte = Number.parseInt(token.slice(start, start + 2), 16) / 255;
    return byte <= 0.040_45 ? byte / 12.92 : ((byte + 0.055) / 1.055) ** 2.4;
  }) as Rgb;
};

const luminance = (token: string): number => {
  const [red, green, blue] = hexToLinear(token);
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
};

/** The WCAG contrast ratio of two colours. */
const contrast = (first: string, second: string): number => {
  const [lighter, darker] = [luminance(first), luminance(second)].toSorted((x, y) => y - x) as [
    number,
    number,
  ];
  return (lighter + 0.05) / (darker + 0.05);
};

type Pairs = Record<string, { color: string; on: Record<string, string> }>;

/** Where a row of the list can sit: at rest, under the pointer, selected. */
const rowSurfacesOf = (colors: Palette) => ({
  background: colors.background,
  surfaceHover: colors.surfaceHover,
  surfaceSelected: colors.surfaceSelected,
});

/** A button, at rest and under the pointer. */
const controlsOf = (colors: Palette) => ({
  control: colors.control,
  controlHover: colors.controlHover,
});

/** Each text colour of the panel, with every surface it is drawn on. */
const textOf = (colors: Palette): Pairs => {
  const rowSurfaces = rowSurfacesOf(colors);
  const everySurface = {
    ...rowSurfaces,
    ...controlsOf(colors),
    surface: colors.surface,
    surfaceBar: colors.surfaceBar,
  };
  // A level on a row and on its filter, a count, a chosen category. Swapping the two colours of
  // a tone (a picked filter's count, a fatal row) gives the same ratio.
  const tones = Object.fromEntries(
    Object.entries(colors.tone).map(([name, tone]) => [
      `tone.${name}.color`,
      { color: tone.color, on: { bg: tone.bg } },
    ])
  );

  return {
    // A category in a row and in the detail.
    accent: { color: colors.accent, on: rowSurfaces },
    // A record's data, in the detail pane.
    "json.key": { color: colors.json.key, on: { background: colors.background } },
    "json.literal": { color: colors.json.literal, on: { background: colors.background } },
    "json.number": { color: colors.json.number, on: { background: colors.background } },
    "json.punctuation": { color: colors.json.punctuation, on: { background: colors.background } },
    "json.string": { color: colors.json.string, on: { background: colors.background } },
    textPrimary: { color: colors.textPrimary, on: everySurface },
    // Also a field's placeholder, on the search field and on the one in the category list.
    textSecondary: { color: colors.textSecondary, on: everySurface },
    ...tones,
    // "DevTools" is written in a gradient, which axe does not measure: both ends are.
    wordmarkFrom: { color: colors.wordmarkFrom, on: { background: colors.background } },
    wordmarkTo: { color: colors.wordmarkTo, on: { background: colors.background } },
  };
};

/**
 * What marks a control out without being text, with every surface it is drawn on: axe has
 * no rule for these.
 */
const shapesOf = (colors: Palette): Pairs => ({
  // The tick of a chosen category, in the list, at rest and under the pointer.
  accent: {
    color: colors.accent,
    on: { surface: colors.surface, surfaceHover: colors.surfaceHover },
  },
  // The outline of the search field and of the category button, and of the field in the category list.
  borderField: {
    color: colors.borderField,
    on: { background: colors.background, surface: colors.surface },
  },
});

const pairsOf = (colours: Pairs) =>
  Object.entries(colours).flatMap(([name, { color, on }]) =>
    Object.entries(on).map(([surface, background]) => ({ background, color, name, surface }))
  );

describe("theme contrast", () => {
  it("reads a colour the way a browser paints it", () => {
    expect(contrast("#ffffff", "#000000")).toBeCloseTo(21, 5);
    expect(contrast("#6366f1", "#ffffff")).toBeCloseTo(4.47, 2);
  });

  describe.each(Object.entries(palettes))("the %s palette", (_name, colors) => {
    it.each(pairsOf(textOf(colors)))(
      "$name on $surface has 4.5:1 for text",
      ({ background, color }) => {
        expect(contrast(color, background)).toBeGreaterThanOrEqual(4.5);
      }
    );

    it.each(pairsOf(shapesOf(colors)))(
      "$name on $surface has 3:1 for a shape",
      ({ background, color }) => {
        expect(contrast(color, background)).toBeGreaterThanOrEqual(3);
      }
    );

    it.each(
      Object.entries({
        ...rowSurfacesOf(colors),
        ...controlsOf(colors),
        surface: colors.surface,
        surfaceBar: colors.surfaceBar,
      })
    )("the focus ring on %s has 3:1", (_surface, surface) => {
      expect(contrast(colors.accent, surface)).toBeGreaterThanOrEqual(3);
    });
  });
});

describe("theme variables", () => {
  it("gives every colour the panel reads a value, in both palettes", () => {
    const read = JSON.stringify(theme.colors).match(/--lt-dt-[\w-]+/gu) ?? [];

    expect(read.length).toBeGreaterThan(0);
    for (const name of ["dark", "light"] as const) {
      const declared = themeVariables(name) as Record<string, string>;
      expect(read.filter((variable) => declared[variable] === undefined)).toStrictEqual([]);
    }
  });
});

describe("level colours", () => {
  it("gives every level a tone of its own", () => {
    const tones = LOG_LEVELS.map((level) => getLevelColors(level).bg);

    expect(new Set(tones).size).toBe(LOG_LEVELS.length);
  });

  it("draws a level it does not know as info", () => {
    expect(getLevelColors("notice")).toBe(getLevelColors("info"));
  });
});
