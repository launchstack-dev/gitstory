import { GitStoryData } from "@/types";
import { longestRun } from "@/lib/contributionRun";
import { currentStoryYear } from "@/lib/storyYear";

export const SLIDE_DURATION_MS = 6000; // 6 seconds per slide

function demoActivity(year: number, now: Date) {
  const start = Date.UTC(year, 0, 1);
  const end = Date.UTC(year + 1, 0, 1);
  const dates = Array.from({ length: (end - start) / 86_400_000 }, (_, i) => new Date(Date.UTC(year, 0, i + 1)));
  const velocityData: GitStoryData["velocityData"] = [];
  const contributions: GitStoryData["contributions"] = [];
  const weekdayStats = [0, 0, 0, 0, 0, 0, 0];
  let totalCommits = 0;

  for (const date of dates) {
    const weekday = date.getUTCDay();
    const weekend = weekday === 0 || weekday === 6;
    let count = 0;
    if (date <= now) {
      if (weekend) {
        if (Math.random() > 0.8) count = Math.floor(Math.random() * 8) + 1;
      } else {
        if (Math.random() > 0.15) count = Math.floor(Math.random() * 15) + 3;
        if (Math.random() > 0.96) count += Math.floor(Math.random() * 40) + 15;
      }
    }
    contributions.push({ date: date.toISOString().slice(0, 10), count });
    velocityData.push({ date: date.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" }), commits: count });
    weekdayStats[weekday] += count;
    totalCommits += count;
  }

  return { velocityData, contributions, weekdayStats, totalCommits };
}

export function demoStory(year = currentStoryYear(), now = new Date()): GitStoryData {
  const { velocityData, contributions, weekdayStats, totalCommits } = demoActivity(year, now);
  return {
    username: "creative-dev",
    avatarUrl: "https://picsum.photos/200/200",
    year,
    totalCommits,
    longestStreak: longestRun(contributions).length,
    busiestDay: "Thursdays",
    topLanguages: [
      { name: "Python", color: "#3572A5", percentage: 55, count: 55 },
      { name: "Jupyter Notebook", color: "#DA5B0B", percentage: 25, count: 25 },
      { name: "Rust", color: "#DEA584", percentage: 20, count: 20 },
    ],
    topRepo: {
      name: "neuro-net-v2",
      description: "Distributed inference engine for LLMs on consumer hardware.",
      stars: 3420,
      language: "Python",
      topics: ["ai", "machine-learning", "inference"],
      url: "https://github.com/creative-dev/neuro-net-v2",
    },
    topRepos: [
      {
        name: "neuro-net-v2",
        description: "Distributed inference engine for LLMs on consumer hardware.",
        stars: 3420,
        language: "Python",
        topics: ["ai", "machine-learning", "inference"],
        url: "https://github.com/creative-dev/neuro-net-v2",
      },
      {
        name: "rust-gpu-compute",
        description: "High-performance GPU computing library written in Rust.",
        stars: 1850,
        language: "Rust",
        topics: ["rust", "gpu", "cuda"],
        url: "https://github.com/creative-dev/rust-gpu-compute",
      },
      {
        name: "ai-code-reviewer",
        description: "AI-powered code review assistant for GitHub PRs.",
        stars: 920,
        language: "TypeScript",
        topics: ["ai", "code-review", "github-action"],
        url: "https://github.com/creative-dev/ai-code-reviewer",
      },
      {
        name: "ml-notebooks",
        description: "Collection of machine learning experiments and tutorials.",
        stars: 540,
        language: "Jupyter Notebook",
        topics: ["machine-learning", "tutorials"],
        url: "https://github.com/creative-dev/ml-notebooks",
      },
      {
        name: "dotfiles",
        description: "Personal development environment configuration.",
        stars: 180,
        language: "Shell",
        topics: ["dotfiles", "config"],
        url: "https://github.com/creative-dev/dotfiles",
      },
    ],
    velocityData,
    weekdayStats,
    productivity: {
      timeOfDay: "Late Night",
      peakHour: 23,
    },
    archetype: "The Relentless Builder",
    contributionBreakdown: {
      commits: totalCommits,
      prs: 45,
      issues: 12,
      reviews: 8
    },
    community: {
      followers: 1204,
      following: 85,
      totalStars: 4500,
      totalRepos: 42
    },
    contributions,
    joinedAt: "2022-03-15T10:30:00Z" // Mock join date ~3 years ago
  };
}
