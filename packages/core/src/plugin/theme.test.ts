import { theme } from "./theme";

/** The relative luminance of a `#rgb` or `#rrggbb` colour. */
const luminance = (token: string): number => {
  const hex = token.length === 4 ? [...token.slice(1)].map((c) => c + c).join("") : token.slice(1);
  const [red, green, blue] = [0, 2, 4].map((start) => {
    const byte = Number.parseInt(hex.slice(start, start + 2), 16) / 255;
    return byte <= 0.040_45 ? byte / 12.92 : ((byte + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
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

const { colors } = theme;

/** What a see-through colour looks like on the surface under it. */
const over = (top: string, alpha: number, under: string): string => {
  const channel = (token: string, start: number) =>
    Number.parseInt(token.slice(1).slice(start, start + 2), 16);
  return `#${[0, 2, 4]
    .map((start) =>
      Math.round(channel(top, start) * alpha + channel(under, start) * (1 - alpha))
        .toString(16)
        .padStart(2, "0")
    )
    .join("")}`;
};

/** A chosen category's chip, under the category button: toolbar.tsx tints the panel with 15% of this. */
const chip = over(colors.borderFocus, 0.15, colors.background);

/** The tint behind an expanded row and its detail, one for each level. */
const levelTints = Object.fromEntries(
  Object.entries(colors.levels).map(([level, { bg }]) => [`levels.${level}.bg`, bg])
);

/** Where a row of the list can sit: at rest, under the pointer, expanded. */
const rowSurfaces = {
  background: colors.background,
  surfaceHover: colors.surfaceHover,
  ...levelTints,
};

/** Each text colour of the panel, with every surface it is drawn on. */
const text: Record<string, { color: string; on: Record<string, string> }> = {
  accent: { color: colors.accent, on: rowSurfaces },
  accentHover: { color: colors.accentHover, on: { chip } },
  textDimmed: { color: colors.textDimmed, on: rowSurfaces },
  // Also a field's placeholder, on the sidebar's fields and on the one in the category list.
  textMuted: {
    color: colors.textMuted,
    on: { background: colors.background, surface: colors.surface, ...levelTints },
  },
  textPrimary: { color: colors.textPrimary, on: { ...rowSurfaces, surface: colors.surface } },
  textSecondary: { color: colors.textSecondary, on: levelTints },
  ...Object.fromEntries(
    Object.entries(colors.levels).flatMap(([level, { badge, bg, color, text: onBadge }]) => [
      // The badge in a row, and the toggle of a level that is shown.
      [`levels.${level}.text`, { color: onBadge, on: { badge } }],
      // The toggle of a level that is hidden, and the level's name in the detail.
      [`levels.${level}.color`, { color, on: { background: colors.background, bg } }],
    ])
  ),
};

/**
 * What marks a control out without being text, with every surface it is drawn on: axe has
 * no rule for these.
 */
const shapes: Record<string, { color: string; on: Record<string, string> }> = {
  borderInput: {
    color: colors.borderInput,
    on: { background: colors.background, surface: colors.surface },
  },
  // The cross that removes a chip.
  textMuted: { color: colors.textMuted, on: { chip } },
};

const pairsOf = (colours: typeof text) =>
  Object.entries(colours).flatMap(([name, { color, on }]) =>
    Object.entries(on).map(([surface, background]) => ({ background, color, name, surface }))
  );

describe("theme contrast", () => {
  it("reads a colour the way a browser paints it", () => {
    expect(contrast("#fff", "#000")).toBeCloseTo(21, 5);
    expect(contrast("#6366f1", "#ffffff")).toBeCloseTo(4.47, 2);
  });

  it.each(pairsOf(text))("$name on $surface has 4.5:1 for text", ({ background, color }) => {
    expect(contrast(color, background)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(pairsOf(shapes))("$name on $surface has 3:1 for a shape", ({ background, color }) => {
    expect(contrast(color, background)).toBeGreaterThanOrEqual(3);
  });

  it.each(Object.entries({ ...rowSurfaces, surface: colors.surface }))(
    "the focus ring on %s has 3:1",
    (_name, surface) => {
      expect(contrast(colors.accent, surface)).toBeGreaterThanOrEqual(3);
    }
  );
});
