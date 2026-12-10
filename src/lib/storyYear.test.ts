import { expect, test } from "bun:test";
import { currentStoryYear, resolveStoryYear, storyPath } from "./storyYear";

test("edition rollover is UTC and old valid years remain addressable", () => {
  expect(currentStoryYear(new Date("2026-12-31T20:00:00-05:00"))).toBe(2027);
  expect(resolveStoryYear("2025", 2026)).toBe(2025);
  expect(resolveStoryYear("2027", 2026)).toBe(2026);
  expect(resolveStoryYear(["2025", "2026"], 2026)).toBe(2026);
  expect(resolveStoryYear("2e3", 2026)).toBe(2026);
  expect(storyPath("octo", 2025)).toBe("/octo?year=2025");
});
