import { test, expect } from "bun:test";
import { buildStory, mergeSlices, parseSpend, type GitHubSlice } from "@/services/story";

const repo = (name: string, stars: number) => ({
  name, description: "d", stargazers_count: stars, forks_count: 0, language: "Go", topics: [],
  html_url: `https://github.com/x/${name}`, size: 100, pushed_at: "2025-06-01T00:00:00Z",
  created_at: "2024-01-01T00:00:00Z", updated_at: "2025-06-01T00:00:00Z", fork: false,
});

const slice = (login: string, contributions: [string, number][], repos: ReturnType<typeof repo>[]): GitHubSlice => ({
  user: { login, avatar_url: "a", followers: 1, following: 1, public_repos: repos.length, created_at: "2020-01-01T00:00:00Z" },
  isAuthenticatedUser: false,
  repos,
  contributions: contributions.map(([date, count]) => ({ date, count })),
  events: [],
  prCount: 1, issueCount: 1, reviewCount: 1,
});

const work = slice("work", [["2025-01-01", 2], ["2025-01-02", 1]], [repo("a", 5), repo("shared", 1)]);
const personal = slice("me", [["2025-01-02", 4], ["2025-01-03", 1]], [repo("shared", 1), repo("b", 2)]);

test("merge sums contributions per day, dedupes repos, keeps first account as headline", () => {
  const m = mergeSlices([work, personal]);
  expect(m.contributions.find(c => c.date === "2025-01-02")?.count).toBe(5);
  expect(m.repos.map(r => r.name).sort()).toEqual(["a", "b", "shared"]);
  expect(m.user.login).toBe("work");
  expect(m.prCount).toBe(2);
  expect(m.totalRepos).toBe(4);
});

test("buildStory with two accounts", () => {
  const s = buildStory([work, personal], [], 2025);
  expect(s.username).toBe("work");
  expect(s.totalCommits).toBe(8);
  expect(s.spend).toBeUndefined();
});

test("parseSpend reads ccusage daily JSON", () => {
  const s = parseSpend("claude", JSON.stringify({ daily: [
    { date: "2025-03-01", totalTokens: 100, totalCost: 1.5 },
    { date: "2025-03-02", inputTokens: 10, outputTokens: 20, cacheReadTokens: 70, totalCost: 0.5 },
  ] }));
  expect(s.days.map(d => d.tokens)).toEqual([100, 100]);
});

test("parseSpend reads newer ccusage rows keyed by period", () => {
  const s = parseSpend("all", JSON.stringify({ daily: [{ period: "2025-11-30", totalTokens: 712399, totalCost: 1.13 }] }));
  expect(s.days).toEqual([{ date: "2025-11-30", tokens: 712399, costUsd: 1.13 }]);
});

test("parseSpend rejects bad input", () => {
  expect(() => parseSpend("f", "nope")).toThrow("not valid JSON");
  expect(() => parseSpend("f", "{}")).toThrow("daily");
  expect(() => parseSpend("f", '{"daily":[]}')).toThrow("no daily rows");
});

test("multiple spend sources add up and appear in the story", () => {
  const a = parseSpend("claude", JSON.stringify({ daily: [{ date: "2025-03-01", totalTokens: 100, totalCost: 1 }] }));
  const b = parseSpend("codex", JSON.stringify({ daily: [{ date: "2025-03-01", totalTokens: 50, totalCost: 2 }, { date: "2025-03-02", totalTokens: 10, totalCost: 0 }] }));
  const { spend } = buildStory([work], [a, b], 2025);
  expect(spend?.totalTokens).toBe(160);
  expect(spend?.totalCostUsd).toBe(3);
  expect(spend?.peakDay).toEqual({ date: "2025-03-01", tokens: 150 });
  expect(spend?.sources.map(s => s.source)).toEqual(["claude", "codex"]);
});

test("the longest streak does not count an omitted contribution date as consecutive", () => {
  const story = buildStory([slice("gapped", [["2025-01-01", 1], ["2025-01-03", 1]], [])], [], 2025);
  expect(story.longestStreak).toBe(1);
});

test("the edition ignores neighboring-year dates before tallying or finding the streak", () => {
  const story = buildStory([slice("gapped", [["2025-12-31", 100], ["2026-01-01", 2], ["2026-01-02", 3]], [])], [], 2026);
  expect(story.year).toBe(2026);
  expect(story.totalCommits).toBe(5);
  expect(story.longestStreak).toBe(2);
  expect(story.contributions.map(day => day.date)).toEqual(["2026-01-01", "2026-01-02"]);
});
