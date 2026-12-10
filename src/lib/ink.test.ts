import { test, expect, describe } from "bun:test";
import { contrast, hexToOklch, inkPair, textInk, PAPER, DEFAULT_INKS, inkVars } from "@/lib/ink";

const langs = (...colors: string[]) => ({
  topLanguages: colors.map((color, i) => ({ name: `L${i}`, color, percentage: 50, count: 1 })),
});

const hueGap = (a: number, b: number) => {
  const d = Math.abs(a - b) % 360;
  return Math.min(d, 360 - d);
};

describe("color math", () => {
  test("contrast follows WCAG: black on white is 21, same color is 1", () => {
    expect(contrast("#000000", "#ffffff")).toBeCloseTo(21, 1);
    expect(contrast("#777777", "#777777")).toBeCloseTo(1, 5);
  });

  test("hexToOklch matches known OKLCH values", () => {
    const red = hexToOklch("#ff0000");
    expect(red.l).toBeCloseTo(0.628, 2);
    expect(red.c).toBeCloseTo(0.258, 2);
    expect(red.h).toBeCloseTo(29.2, 0);
    expect(hexToOklch("#ffffff").l).toBeCloseTo(1, 2);
  });
});

describe("inkPair fixtures", () => {
  test("no languages: fixed default pair", () => {
    expect(inkPair({ topLanguages: [] })).toEqual(DEFAULT_INKS);
  });

  test("the unknown-language grey and the Polyglot white fall back to the default", () => {
    expect(inkPair(langs("#FFFFFF"))).toEqual(DEFAULT_INKS);
    expect(inkPair(langs("#A3A3A3", "#555555"))).toEqual(DEFAULT_INKS);
  });

  test("one language: second ink is a distinct hue", () => {
    const { a, b } = inkPair(langs("#3178C6"));
    expect(hueGap(hexToOklch(a).h, hexToOklch(b).h)).toBeGreaterThanOrEqual(49.5);
  });

  test("two near-identical colors are pushed at least 50 degrees apart", () => {
    const { a, b } = inkPair(langs("#3178C6", "#3279C7"));
    expect(hueGap(hexToOklch(a).h, hexToOklch(b).h)).toBeGreaterThanOrEqual(49.5);
  });

  test("very light color is darkened into the 0.55-0.75 lightness band", () => {
    const { a } = inkPair(langs("#F7DF1E", "#3178C6"));
    const { l } = hexToOklch(a);
    expect(l).toBeGreaterThanOrEqual(0.54);
    expect(l).toBeLessThanOrEqual(0.76);
  });

  test("very dark color is lightened into the band", () => {
    const { a } = inkPair(langs("#1b1f24", "#3178C6"));
    expect(hexToOklch(a).l).toBeGreaterThanOrEqual(0.54);
  });

  test("very dull color gets at least 0.12 chroma", () => {
    const { a } = inkPair(langs("#8a8a7a", "#3178C6"));
    expect(hexToOklch(a).c).toBeGreaterThanOrEqual(0.115);
  });

  test("same story gives the same pair", () => {
    expect(inkPair(langs("#3178C6", "#e34c26"))).toEqual(inkPair(langs("#3178C6", "#e34c26")));
  });

  test("different top languages give different pairs", () => {
    expect(inkPair(langs("#3178C6", "#e34c26"))).not.toEqual(inkPair(langs("#dea584", "#41b883")));
  });
});

// About 20 real top-language pairs (GitHub's own language colors).
const REAL_PAIRS: [string, string][] = [
  ["#3178C6", "#F7DF1E"], // TypeScript, JavaScript
  ["#3572A5", "#e34c26"], // Python, HTML
  ["#00ADD8", "#dea584"], // Go, Rust
  ["#f34b7d", "#555555"], // C++, C
  ["#178600", "#b07219"], // C#, Java
  ["#41b883", "#563d7c"], // Vue, CSS
  ["#ff3e00", "#3178C6"], // Svelte, TypeScript
  ["#701516", "#CC342D"], // Ruby, Ruby-ish
  ["#F05138", "#A97BFF"], // Swift, Kotlin
  ["#4F5D95", "#89e051"], // PHP, Shell
  ["#000080", "#ffffff"], // very dark, white
  ["#1b1f24", "#1d365d"], // MDX, Less
  ["#f7a41d", "#6E4C13"], // Zig, Assembly
  ["#438eff", "#c6538c"], // Objective-C, SCSS
  ["#e16737", "#3d6117"], // Lua-ish, dark green
  ["#FFFF00", "#FFFFA0"], // very light, near-identical
  ["#8a8a7a", "#8b8b7b"], // very dull, near-identical
  ["#00FF00", "#00FFFF"], // saturated light
  ["#0000FF", "#8000FF"], // saturated blue/violet, close hues
  ["#3178C6", "#3178C6"], // identical
];

describe("contrast on paper", () => {
  for (const theme of ["light", "dark"] as const) {
    test(`every real pair gives at least 4.5:1 text ink on ${theme} paper`, () => {
      expect(REAL_PAIRS.length).toBeGreaterThanOrEqual(20);
      for (const [x, y] of REAL_PAIRS) {
        const { a, b } = inkPair(langs(x, y));
        expect(contrast(textInk(a, theme), PAPER[theme])).toBeGreaterThanOrEqual(4.5);
        expect(contrast(textInk(b, theme), PAPER[theme])).toBeGreaterThanOrEqual(4.5);
      }
    });

    test(`default inks give at least 4.5:1 on ${theme} paper`, () => {
      expect(contrast(textInk(DEFAULT_INKS.a, theme), PAPER[theme])).toBeGreaterThanOrEqual(4.5);
      expect(contrast(textInk(DEFAULT_INKS.b, theme), PAPER[theme])).toBeGreaterThanOrEqual(4.5);
    });
  }

  test("every real pair keeps the 50 degree hue gap", () => {
    for (const [x, y] of REAL_PAIRS) {
      const { a, b } = inkPair(langs(x, y));
      expect(hueGap(hexToOklch(a).h, hexToOklch(b).h)).toBeGreaterThanOrEqual(49);
    }
  });
});

test("inkVars exposes the pair and its per-theme text inks as CSS variables", () => {
  const v = inkVars(langs("#3178C6", "#e34c26"));
  const { a, b } = inkPair(langs("#3178C6", "#e34c26"));
  expect(v["--ink-a"]).toBe(a);
  expect(v["--ink-b"]).toBe(b);
  expect(v["--ink-a-text-light"]).toBe(textInk(a, "light"));
  expect(v["--ink-b-text-dark"]).toBe(textInk(b, "dark"));
});

test("nearby red hues still produce two saturated inks after gamut mapping", () => {
  const { a, b } = inkPair(langs("#b07219", "#701516"));
  expect(hexToOklch(a).c).toBeGreaterThanOrEqual(0.12);
  expect(hexToOklch(b).c).toBeGreaterThanOrEqual(0.12);
  expect(hueGap(hexToOklch(a).h, hexToOklch(b).h)).toBeGreaterThanOrEqual(50);
});

test("default pigments use the same lightness and chroma bounds as language inks", () => {
  for (const color of Object.values(DEFAULT_INKS)) {
    const { l, c } = hexToOklch(color);
    expect(l).toBeGreaterThanOrEqual(0.55);
    expect(l).toBeLessThanOrEqual(0.75);
    expect(c).toBeGreaterThanOrEqual(0.12);
  }
});
