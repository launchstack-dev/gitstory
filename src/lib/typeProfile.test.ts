import { test, expect } from "bun:test";
import { typeProfile, WDTH_RANGE, WGHT_RANGE } from "@/lib/typeProfile";

const story = (peakHour: number, totalCommits: number) => ({ productivity: { timeOfDay: "x", peakHour }, totalCommits });

const inRange = (p: { width: number; weight: number }) => {
  expect(p.width).toBeGreaterThanOrEqual(WDTH_RANGE[0]);
  expect(p.width).toBeLessThanOrEqual(WDTH_RANGE[1]);
  expect(p.weight).toBeGreaterThanOrEqual(WGHT_RANGE[0]);
  expect(p.weight).toBeLessThanOrEqual(WGHT_RANGE[1]);
};

test("night owl is narrower and heavier than a morning person, by a visible margin", () => {
  const owl = typeProfile(story(2, 800));
  const morning = typeProfile(story(8, 800));
  expect(morning.width - owl.width).toBeGreaterThanOrEqual(25);
  expect(owl.weight - morning.weight).toBeGreaterThanOrEqual(150);
});

test("more commits means heavier letters at the same hour", () => {
  expect(typeProfile(story(14, 3000)).weight).toBeGreaterThan(typeProfile(story(14, 40)).weight);
});

test("output stays inside the axis range for empty and extreme data", () => {
  const odd = [story(0, 0), story(23, 1e9), story(-5, -10), story(99, 5), story(NaN, NaN), story(Infinity, Infinity)];
  for (const s of odd) inRange(typeProfile(s));
  inRange(typeProfile({} as never));
});

test("ordinary users spread across the range instead of clustering mid-axis", () => {
  const hours = [1, 4, 7, 10, 13, 16, 19, 22];
  const widths = hours.map(h => typeProfile(story(h, 600)).width);
  expect(Math.max(...widths) - Math.min(...widths)).toBeGreaterThanOrEqual(50);
});
