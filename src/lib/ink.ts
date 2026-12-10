import type { GitStoryData } from "@/types";

export const PAPER = { light: "#f8efdd", dark: "#201c20" };
export const DEFAULT_INKS = { a: "#4d70cc", b: "#ba502e" };
export type PrintMode = keyof typeof PAPER;
type Triple = [number, number, number];

function linear(c: number) {
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function rgb(hex: string): Triple {
  return [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255) as Triple;
}

export function contrast(a: string, b: string) {
  const Y = (hex: string) => {
    const [r, g, b] = rgb(hex).map(linear);
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const A = Y(a) + 0.05, B = Y(b) + 0.05;
  return Math.max(A, B) / Math.min(A, B);
}

export function hexToOklch(hex: string) {
  const [r, g, b] = rgb(hex).map(linear);
  const x = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const y = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const z = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const a = 1.9779984951 * x - 2.428592205 * y + 0.4505937099 * z;
  const bb = 0.0259040371 * x + 0.7827717662 * y - 0.808675766 * z;
  return { l: 0.2104542553 * x + 0.793617785 * y - 0.0040720468 * z, c: Math.hypot(a, bb), h: (Math.atan2(bb, a) * 180 / Math.PI + 360) % 360 };
}

/** Fit chroma into sRGB without RGB clipping (which would shift the hue). */
function spot(l: number, chroma: number, h: number) {
  const angle = h * Math.PI / 180;
  let result: Triple;
  let c = chroma;
  do {
    const a = c * Math.cos(angle), b = c * Math.sin(angle);
    const x = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
    const y = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
    const z = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
    result = [
      4.0767416621 * x - 3.3077115913 * y + 0.2309699292 * z,
      -1.2684380046 * x + 2.6097574011 * y - 0.3413193965 * z,
      -0.0041960863 * x - 0.7034186147 * y + 1.707614701 * z,
    ];
    c *= 0.95;
  } while (c > 0.0001 && result.some(v => v < 0 || v > 1));
  return "#" + result.map(v => {
    const gamma = v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055;
    return Math.round(Math.min(1, Math.max(0, gamma)) * 255).toString(16).padStart(2, "0");
  }).join("");
}

function hueGap(a: number, b: number) {
  const gap = Math.abs(a - b);
  return Math.min(gap, 360 - gap);
}

// Walk nearby lightness values first to keep the source hue. Some cyan-green
// hues cannot reach the saturation floor in sRGB at their original lightness.
function pigment(l: number, c: number, h: number, otherHue?: number) {
  for (let turn = 0; turn <= 180; turn += 3) {
    for (const offset of turn === 0 ? [0] : [turn, -turn]) {
      const hue = (h + offset + 360) % 360;
      if (otherHue !== undefined && hueGap(hue, otherHue) < 52) continue;
      for (let step = 0; step <= 20; step++) {
        for (const delta of step === 0 ? [0] : [step, -step]) {
          const light = l + delta / 100;
          if (light < 0.55 || light > 0.75) continue;
          const ink = spot(light, c, hue);
          if (hexToOklch(ink).c >= 0.12) return ink;
        }
      }
    }
  }
  return otherHue === undefined || hueGap(hexToOklch(DEFAULT_INKS.a).h, otherHue) >= 52
    ? DEFAULT_INKS.a : DEFAULT_INKS.b;
}

type LanguageData = Pick<GitStoryData, "topLanguages">;

export function inkPair({ topLanguages }: LanguageData) {
  const colors = topLanguages.slice(0, 2)
    .map(({ color }) => color)
    .filter(color => /^#[0-9a-f]{6}$/i.test(color))
    .map(hexToOklch);
  if (!colors.length || colors.every(c => c.c < 0.005)) return DEFAULT_INKS;
  const [first, second] = colors;
  const h = first.c > 0.005 ? first.h : hexToOklch(DEFAULT_INKS.a).h;
  const secondaryHue = second && second.c > 0.005 ? second.h : (h + 146) % 360;
  const clamp = (l: number) => Math.max(0.55, Math.min(0.74, l));
  const firstInk = pigment(clamp(first.l), Math.max(0.125, Math.min(0.2, first.c)), h);
  const firstHue = hexToOklch(firstInk).h;
  const bHue = hueGap(firstHue, secondaryHue) < 52 ? (firstHue + 120) % 360 : secondaryHue;
  return {
    a: firstInk,
    b: pigment(clamp(second?.l ?? 0.61), Math.max(0.125, Math.min(0.2, second?.c ?? 0.15)), bHue, firstHue),
  };
}

export function textInk(ink: string, mode: PrintMode) {
  const { l, c, h } = hexToOklch(ink);
  if (contrast(ink, PAPER[mode]) >= 4.5) return ink;
  for (let n = 1; n <= 100; n++) {
    const adjusted = Math.max(0, Math.min(1, l + (mode === "dark" ? 1 : -1) * n / 100));
    const candidate = spot(adjusted, c, h);
    if (contrast(candidate, PAPER[mode]) >= 4.5) return candidate;
  }
  return mode === "dark" ? "#ffffff" : "#000000";
}

export function inkVars(data: LanguageData) {
  const { a, b } = inkPair(data);
  return {
    "--ink-a": a, "--ink-b": b,
    "--ink-a-text-light": textInk(a, "light"), "--ink-b-text-light": textInk(b, "light"),
    "--ink-a-text-dark": textInk(a, "dark"), "--ink-b-text-dark": textInk(b, "dark"),
    "--print-paper-light": PAPER.light, "--print-paper-dark": PAPER.dark,
  } satisfies Record<`--${string}`, string>;
}
