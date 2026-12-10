import { Suspense } from "react";
import StoryView from "@/components/StoryView";
import publicActivity from "../public-activity-2025.json";
import type { GitStoryData } from "@/types";

const repos = [
  { name: "paper-trail", description: "An annotated index for a growing archive of little projects.", language: "TypeScript", url: "https://example.com/repo", stars: 43, topics: ["editorial", "nextjs", "design-systems", "typescript"] },
  { name: "twill", description: "Experiments with the shape of a year.", language: "Rust", url: "https://example.com/twill", stars: 21, topics: ["svg", "data-visualization", "patterns"] },
  { name: "an-unusually-long-repository-name-for-testing-wrapping-at-the-edge", description: "This is a longer description. It gets deliberately line-clamped as in the original story.", language: "CSS", url: "https://example.com/third", stars: 0, topics: ["generative-art", "open-source"] },
];
const contributions = Array.from({ length: 365 }, (_, i) => ({
  date: new Date(Date.UTC(2025, 0, i + 1)).toISOString().slice(0, 10),
  count: i >= 71 && i <= 103 || (i * 19) % 23 > 6 ? (i * 17) % 13 + 1 : 0,
}));

const fixture: GitStoryData = {
  username: "open-press",
  avatarUrl: "/fixture-avatar.svg",
  year: 2025,
  totalCommits: contributions.reduce((sum, day) => sum + day.count, 0),
  longestStreak: 38,
  busiestDay: "Wednesdays",
  topLanguages: [
    { name: "TypeScript", count: 52, percentage: 52, color: "#3178c6" },
    { name: "Rust", count: 29, percentage: 29, color: "#dea584" },
    { name: "CSS", count: 19, percentage: 19, color: "#563d7c" },
  ],
  topRepo: repos[0],
  topRepos: repos,
  velocityData: contributions.map(d => ({
    date: new Date(d.date).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" }), commits: d.count,
  })),
  weekdayStats: [61, 231, 210, 399, 210, 165, 104],
  productivity: { timeOfDay: "Late Night", peakHour: 1 },
  archetype: "The Midnight Architect",
  community: { followers: 91, following: 16, totalRepos: 32, totalStars: 84 },
  contributionBreakdown: { commits: 2780, prs: 191, reviews: 34, issues: 17 },
  contributions,
  joinedAt: "2016-08-01T00:00:00Z",
  spend: {
    totalTokens: 49_200_000, totalCostUsd: 78.99,
    peakDay: { date: "2025-03-12", tokens: 2_900_000 },
    firstDate: "2025-02-01", lastDate: "2025-11-24",
    sources: [{ source: "Codex", tokens: 24_800_000, costUsd: 36.30 }, { source: "Claude", tokens: 24_400_000, costUsd: 42.69 }], daily: [],
  },
};

export default async function Page({ searchParams }: { searchParams: Promise<{ sparse?: string; publicActivity?: string; wide?: string }> }) {
  const { sparse, publicActivity: showPublicActivity, wide } = await searchParams;
  const data = sparse ? {
    ...fixture, username: "a-very-long-user-name-to-test-small-screens",
    topLanguages: [], topRepos: [], totalCommits: 0, longestStreak: 0, spend: undefined,
    contributions: [], velocityData: [],
  } : showPublicActivity ? {
    ...fixture,
    contributions: contributions.map((day, index) => ({ ...day, count: publicActivity[index] })),
  } : wide ? {
    ...fixture,
    community: { ...fixture.community, totalStars: 1_203_754 },
    productivity: { timeOfDay: "Afternoon", peakHour: 14 },
  } : fixture;
  return <Suspense><StoryView data={data} /></Suspense>;
}
