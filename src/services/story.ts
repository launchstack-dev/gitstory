import { GitStoryData, Language, Repository, ContributionBreakdown, CommunityStats, SpendSummary } from "@/types";
import {
    calculateLanguageScores,
    getTopLanguages,
    calculateRepoScore,
    calculateArchetype,
    calculateProductivity
} from "@/services/scoringAlgorithms";

/* eslint-disable @typescript-eslint/no-explicit-any -- raw GitHub REST payloads are untyped */

// What one GitHub account contributes to a story.
export interface GitHubSlice {
    user: any;
    isAuthenticatedUser: boolean;
    repos: any[];
    contributions: { date: string; count: number }[];
    events: any[];
    prCount: number;
    issueCount: number;
    reviewCount: number;
}

// What one token-spend source (e.g. one ccusage export) contributes to a story.
export interface SpendSlice {
    source: string;
    days: { date: string; tokens: number; costUsd: number }[];
}

// Combine accounts. The first slice is the headline identity; the rest add to it.
export const mergeSlices = (slices: GitHubSlice[]) => {
    const byDay = new Map<string, number>();
    const repoByUrl = new Map<string, any>();
    for (const s of slices) {
        for (const c of s.contributions) byDay.set(c.date, (byDay.get(c.date) || 0) + (c.count || 0));
        for (const r of s.repos) if (!repoByUrl.has(r.html_url)) repoByUrl.set(r.html_url, r);
    }
    return {
        user: slices[0].user,
        totalRepos: slices.reduce((n, s) => n + (s.isAuthenticatedUser
            ? s.user.public_repos + (s.user.total_private_repos || 0)
            : s.user.public_repos), 0),
        repos: [...repoByUrl.values()],
        contributions: [...byDay].map(([date, count]) => ({ date, count })),
        events: slices.flatMap(s => s.events),
        prCount: slices.reduce((n, s) => n + s.prCount, 0),
        issueCount: slices.reduce((n, s) => n + s.issueCount, 0),
        reviewCount: slices.reduce((n, s) => n + s.reviewCount, 0),
    };
};

const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : 0);

// Accepts `ccusage daily --json` output: { daily: [{ date|period, totalTokens, totalCost }] } or the bare array.
export const parseSpend = (source: string, text: string): SpendSlice => {
    let raw: any;
    try { raw = JSON.parse(text); } catch { throw new Error(`${source}: not valid JSON`); }
    const rows = Array.isArray(raw) ? raw : raw?.daily;
    if (!Array.isArray(rows)) throw new Error(`${source}: expected a "daily" array (ccusage daily --json)`);
    // Newer ccusage names the day `period`, older versions `date`.
    const dayOf = (r: any): unknown => r?.date ?? r?.period;
    const days = rows.filter(r => typeof dayOf(r) === "string").map(r => ({
        date: dayOf(r) as string,
        tokens: num(r.totalTokens) || num(r.inputTokens) + num(r.outputTokens) + num(r.cacheCreationTokens) + num(r.cacheReadTokens),
        costUsd: num(r.totalCost ?? r.costUSD),
    }));
    if (!days.length) throw new Error(`${source}: no daily rows found`);
    return { source, days };
};

export const summarizeSpend = (slices: SpendSlice[]): SpendSummary => {
    const byDay = new Map<string, number>();
    for (const s of slices) for (const d of s.days) byDay.set(d.date, (byDay.get(d.date) || 0) + d.tokens);
    const daily = [...byDay].map(([date, tokens]) => ({ date, tokens })).sort((a, b) => a.date.localeCompare(b.date));
    const sources = slices.map(s => ({
        source: s.source,
        tokens: s.days.reduce((n, d) => n + d.tokens, 0),
        costUsd: s.days.reduce((n, d) => n + d.costUsd, 0),
    }));
    return {
        totalTokens: sources.reduce((n, s) => n + s.tokens, 0),
        totalCostUsd: sources.reduce((n, s) => n + s.costUsd, 0),
        peakDay: daily.reduce((p, d) => (d.tokens > p.tokens ? d : p), daily[0]),
        firstDate: daily[0].date,
        lastDate: daily[daily.length - 1].date,
        sources,
        daily,
    };
};

export const buildStory = (slices: GitHubSlice[], spend: SpendSlice[] = []): GitStoryData => {
        const m = mergeSlices(slices);
        const { user, repos, events, prCount, issueCount, reviewCount } = m;
        const contribData = { contributions: m.contributions };

        // A. Velocity & Commits
        const velocityData: { date: string; commits: number }[] = [];
        let totalCommits = 0;
        let currentStreak = 0;
        let maxStreak = 0;
        const weekdayStats = [0, 0, 0, 0, 0, 0, 0]; // Sun-Sat

        const yearData = contribData.contributions || [];
        yearData.sort((a: any, b: any) => new Date(a.date).getTime() - new Date(b.date).getTime());

        for (const day of yearData) {
            const count = day.count || 0;
            totalCommits += count;

            const dateObj = new Date(day.date);
            velocityData.push({
                date: dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
                commits: count
            });

            if (count > 0) weekdayStats[dateObj.getDay()] += count;

            if (count > 0) {
                currentStreak++;
                if (currentStreak > maxStreak) maxStreak = currentStreak;
            } else {
                currentStreak = 0;
            }
        }

        const days = ["Sundays", "Mondays", "Tuesdays", "Wednesdays", "Thursdays", "Fridays", "Saturdays"];
        const maxDayIndex = weekdayStats.indexOf(Math.max(...weekdayStats));
        const busiestDay = days[maxDayIndex];

        // B. Analyze Events for Time-of-day analysis only
        const hourCounts: Record<number, number> = {};

        if (Array.isArray(events)) {
            events.forEach((e: any) => {
                const date = new Date(e.created_at);
                const h = date.getHours();
                hourCounts[h] = (hourCounts[h] || 0) + 1;
            });
        }

        // Use accurate counts from Search API
        const contributionBreakdown: ContributionBreakdown = {
            commits: totalCommits,
            prs: prCount,
            issues: issueCount,
            reviews: reviewCount,
        };

        // C. Top Languages & Community Stars
        const langMap: Record<string, number> = {};
        // Extended language color palette (50+ languages with official GitHub colors)
        const langColors: Record<string, string> = {
            // Web & Frontend
            "TypeScript": "#3178C6", "JavaScript": "#F7DF1E", "HTML": "#e34c26",
            "CSS": "#563d7c", "Vue": "#41b883", "Svelte": "#ff3e00", "SCSS": "#c6538c",
            "Less": "#1d365d", "Astro": "#ff5a03", "MDX": "#1b1f24",

            // Systems & Low-level
            "Rust": "#dea584", "C": "#555555", "C++": "#f34b7d", "C#": "#178600",
            "Go": "#00ADD8", "Zig": "#f7a41d", "Assembly": "#6E4C13", "Objective-C": "#438eff",

            // JVM & Enterprise
            "Java": "#b07219", "Kotlin": "#A97BFF", "Scala": "#c22d40", "Groovy": "#4298b8",
            "Clojure": "#db5855",

            // Scripting & Dynamic
            "Python": "#3572A5", "Ruby": "#701516", "PHP": "#4F5D95", "Perl": "#0298c3",
            "Lua": "#000080", "R": "#198CE7", "Julia": "#a270ba", "Elixir": "#6e4a7e",
            "Erlang": "#B83998", "Haskell": "#5e5086", "OCaml": "#3be133",

            // Mobile
            "Swift": "#F05138", "Dart": "#00B4AB", "Objective-C++": "#6866fb",

            // Data & ML
            "Jupyter Notebook": "#DA5B0B", "MATLAB": "#e16737", "SAS": "#B34936",

            // Shell & Config
            "Shell": "#89e051", "PowerShell": "#012456", "Dockerfile": "#384d54",
            "Makefile": "#427819", "Nix": "#7e7eff", "HCL": "#844fba",

            // Query & Data
            "SQL": "#e38c00", "PLpgSQL": "#336790", "TSQL": "#e38c00", "GraphQL": "#e10098",

            // Markup & Docs
            "Markdown": "#083fa1", "TeX": "#3D6117", "Org": "#77aa99",

            // Other Popular
            "F#": "#b845fc", "Crystal": "#000100", "Nim": "#ffc200", "V": "#4f87c4",
            "Solidity": "#AA6746", "Move": "#4a137a", "Cairo": "#ff4c00",
            "WASM": "#654ff0", "WebAssembly": "#654ff0", "CoffeeScript": "#244776",
            "Elm": "#60B5CC", "PureScript": "#1D222D", "ReasonML": "#ff5847",
            "Raku": "#0000fb", "Fortran": "#4d41b1", "COBOL": "#005ca5", "Ada": "#02f88c",
            "D": "#ba595e", "Vala": "#a56de2", "Hack": "#878787", "ActionScript": "#882B0F"
        };

        let bestRepo: any = null;
        let totalStars = 0;

        // Score all repos and collect stats
        const repoScores: { repo: any; score: number }[] = [];

        if (Array.isArray(repos)) {
            repos.forEach((repo: any) => {
                totalStars += repo.stargazers_count;
                // Calculate score using modular function
                const repoScore = calculateRepoScore(repo);
                repoScores.push({ repo, score: repoScore });
            });
        }

        // Sort by score and get top 5
        repoScores.sort((a, b) => b.score - a.score);
        const topCandidates = repoScores.slice(0, 5);

        // Best repo is the highest scoring
        bestRepo = topCandidates[0]?.repo || null;

        // Calculate language scores using modular function
        const langScoreMap = calculateLanguageScores(repos);
        const topLangScores = getTopLanguages(langScoreMap, 3);

        // Calculate the weight of just the top languages (for normalization to 100%)
        // We normalize among displayed languages so they sum to 100%
        const topLangWeight = topLangScores.reduce((sum, l) => sum + l.weight, 0);

        // Map top languages with percentages that sum to 100%
        // We normalize among the displayed languages so the chart makes visual sense
        const topLanguages: Language[] = topLangScores.map(lang => {
            // Normalize so top 3 sum to 100% (better visual representation)
            // This shows relative dominance among your main languages
            const normalizedPercentage = topLangWeight > 0 ? (lang.weight / topLangWeight) * 100 : 0;

            return {
                name: lang.name,
                count: lang.repoCount,
                // Use normalized percentage so displayed languages add to 100%
                percentage: Math.round(normalizedPercentage),
                color: langColors[lang.name] || "#A3A3A3"
            };
        });

        // Fix rounding errors: ensure percentages sum to exactly 100%
        if (topLanguages.length > 0) {
            const sum = topLanguages.reduce((s, l) => s + l.percentage, 0);
            if (sum !== 100 && sum > 0) {
                // Add the difference to the largest language
                topLanguages[0].percentage += (100 - sum);
            }
        }

        if (topLanguages.length === 0) {
            topLanguages.push({ name: "Polyglot", count: 1, percentage: 100, color: "#FFFFFF" });
        }

        const topRepo: Repository = bestRepo ? {
            name: bestRepo.name,
            description: bestRepo.description || "A project that speaks through its code.",
            stars: bestRepo.stargazers_count,
            language: bestRepo.language || "Unknown",
            topics: bestRepo.topics || [],
            url: bestRepo.html_url
        } : {
            name: "No Public Repos",
            description: "Start coding to write history.",
            stars: 0,
            language: "N/A",
            topics: [],
            url: ""
        };

        // Build top 5 repos array
        const topRepos: Repository[] = topCandidates.slice(0, 5).map(c => ({
            name: c.repo.name,
            description: c.repo.description || "A project that speaks through its code.",
            stars: c.repo.stargazers_count,
            language: c.repo.language || "Unknown",
            topics: c.repo.topics || [],
            url: c.repo.html_url
        }));

        // D. Productivity
        const productivity = calculateProductivity(hourCounts);

        // E. Community Stats
        // If authenticated as the user, use private repo counts
        const totalRepos = m.totalRepos;

        const communityStats: CommunityStats = {
            followers: user.followers,
            following: user.following,
            totalRepos: totalRepos,
            totalStars: totalStars
        };

        // F. Final Archetype
        const archetype = calculateArchetype(contributionBreakdown, communityStats, totalCommits, productivity, weekdayStats);

        return {
            username: user.login,
            avatarUrl: user.avatar_url,
            year: 2025,
            totalCommits,
            longestStreak: maxStreak,
            busiestDay,
            topLanguages,
            topRepo,
            topRepos,
            velocityData,
            weekdayStats,
            productivity,
            archetype,
            contributionBreakdown,
            community: communityStats,
            contributions: yearData,
            joinedAt: user.created_at,
            ...(spend.length ? { spend: summarizeSpend(spend) } : {}),
        };};
