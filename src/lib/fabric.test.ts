import { expect, test } from "bun:test";
import { fabricForYear } from "./fabric";
import { longestRun } from "./contributionRun";

test("the cloth keeps leap days, missing days, and the real longest run", () => {
  const contributions = [
    { date: "2024-02-29", count: 1 }, { date: "2024-03-01", count: 2 },
    { date: "2024-03-04", count: 8 }, { date: "2024-12-31", count: 4 },
    { date: "2023-12-31", count: 45 },
  ];
  const cells = fabricForYear(2024, contributions);
  expect(cells).toHaveLength(366);
  expect(cells.filter(cell => cell.lit).map(cell => cell.date)).toEqual(["2024-02-29", "2024-03-01"]);
  expect(cells.find(cell => cell.date === "2024-03-02")?.count).toBe(0);
  expect(cells.at(-1)?.count).toBe(4);
});

test("ties select the first chronological run, gaps never connect", () => {
  expect(longestRun([
    { date: "2025-01-05", count: 1 },
    { date: "2025-01-02", count: 1 },
  ])).toEqual(["2025-01-02"]);
  expect(fabricForYear(2025, []).filter(cell => cell.lit)).toHaveLength(0);
});

test("the demo uses one UTC date per day and highlights the same streak it reports", async () => {
  const { demoStory } = await import("./constants");
  const data = demoStory(2024);
  expect(new Set(data.contributions.map(day => day.date)).size).toBe(366);
  expect(fabricForYear(data.year, data.contributions).filter(cell => cell.lit)).toHaveLength(data.longestStreak);
});
