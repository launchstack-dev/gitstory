import { GitStoryData } from "@/types";
import { longestRun } from "@/lib/contributionRun";

export const SLIDE_DURATION_MS = 6000; // 6 seconds per slide

const generateYearlyData = () => {
  const data = [];
  for (let i = 0; i < 365; i++) {
    const currentDate = new Date(Date.UTC(2025, 0, i + 1));
    const dayOfWeek = currentDate.getUTCDay();
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

    let commitCount = 0;

    // Simulate realistic commit patterns
    if (isWeekend) {
      // Lower chance of commits on weekends
      commitCount = Math.random() > 0.8 ? Math.floor(Math.random() * 8) + 1 : 0;
    } else {
      // Regular weekday activity
      if (Math.random() > 0.15) {
        commitCount = Math.floor(Math.random() * 15) + 3;
      }
      // Occasional "crunch time" spikes
      if (Math.random() > 0.96) {
        commitCount += Math.floor(Math.random() * 40) + 15;
      }
    }

    data.push({
      isoDate: currentDate.toISOString().slice(0, 10),
      date: currentDate.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" }),
      dayOfWeek,
      commits: commitCount,
    });
  }
  return data;
};

const days = generateYearlyData();
const velocityData = days.map(({ date, commits }) => ({ date, commits }));
const contributions = days.map(({ isoDate, commits }) => ({ date: isoDate, count: commits }));
const totalCommits = days.reduce((total, day) => total + day.commits, 0);
const weekdayStats = [0, 0, 0, 0, 0, 0, 0];
for (const day of days) weekdayStats[day.dayOfWeek] += day.commits;

export const MOCK_DATA: GitStoryData = {
  username: "creative-dev",
  avatarUrl: "https://picsum.photos/200/200",
  year: 2025,
  totalCommits: totalCommits,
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
  velocityData: velocityData,
  weekdayStats: weekdayStats,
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
