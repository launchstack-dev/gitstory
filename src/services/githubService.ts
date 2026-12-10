import { GitStoryData } from "@/types";
import { demoStory } from "@/lib/constants";
import { currentStoryYear } from "@/lib/storyYear";
import { buildStory, type GitHubSlice, type SpendSlice } from "@/services/story";

const GITHUB_API_BASE = "https://api.github.com";
// Third-party API to get contribution graph
const CONTRIB_API = "https://github-contributions-api.jogruber.de/v4";


// Fetch contributions + stats using GitHub GraphQL API (includes private contributions when authenticated)
// This single call replaces: contributions API + 3 separate search API calls = saves 3 API calls!
const fetchContributionsWithGraphQL = async (username: string, headers: HeadersInit, year: number): Promise<{
    contributions: { date: string; count: number }[];
    total: Record<string, number>;
    prCount: number;
    issueCount: number;
    reviewCount: number;
}> => {
    const query = `
        query($username: String!) {
            user(login: $username) {
                contributionsCollection(from: "${year}-01-01T00:00:00Z", to: "${year}-12-31T23:59:59Z") {
                    contributionCalendar {
                        totalContributions
                        weeks {
                            contributionDays {
                                date
                                contributionCount
                            }
                        }
                    }
                    totalPullRequestContributions
                    totalIssueContributions
                    totalPullRequestReviewContributions
                }
            }
        }
    `;

    try {
        const response = await fetch('https://api.github.com/graphql', {
            method: 'POST',
            headers: {
                ...headers,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ query, variables: { username } })
        });

        if (!response.ok) {
            console.warn('GraphQL request failed, falling back to public API');
            return { contributions: [], total: {}, prCount: -1, issueCount: -1, reviewCount: -1 };
        }

        const data = await response.json();

        if (data.errors) {
            console.warn('GraphQL errors:', data.errors);
            return { contributions: [], total: {}, prCount: -1, issueCount: -1, reviewCount: -1 };
        }

        // Transform GraphQL response to match the format expected by the rest of the code
        const collection = data.data?.user?.contributionsCollection;
        const calendar = collection?.contributionCalendar;
        if (!calendar) return { contributions: [], total: {}, prCount: -1, issueCount: -1, reviewCount: -1 };

        const contributions: { date: string; count: number }[] = [];
        calendar.weeks.forEach((week: any) => {
            week.contributionDays.forEach((day: any) => {
                contributions.push({
                    date: day.date,
                    count: day.contributionCount
                });
            });
        });

        return {
            contributions,
            total: { [year]: calendar.totalContributions },
            prCount: collection.totalPullRequestContributions || 0,
            issueCount: collection.totalIssueContributions || 0,
            reviewCount: collection.totalPullRequestReviewContributions || 0
        };
    } catch (error) {
        console.warn('Failed to fetch contributions via GraphQL:', error);
        return { contributions: [], total: {}, prCount: -1, issueCount: -1, reviewCount: -1 };
    }
};

export const fetchGitHubSlice = async (username: string, token?: string, year = currentStoryYear()): Promise<GitHubSlice> => {

    // Helper to fetch all pages of a GitHub API endpoint
    const fetchAllPages = async (url: string, headers: HeadersInit): Promise<any[]> => {
        let allData: any[] = [];
        let currentUrl: string | null = url;

        // Limits the total number of items to prevent infinite loops or excessive API usage
        const MAX_ITEMS = 1000;

        while (currentUrl && allData.length < MAX_ITEMS) {
            const response: Response = await fetch(currentUrl, { headers });
            if (!response.ok) {
                console.warn(`Failed to fetch from ${currentUrl}: ${response.status}`);
                break;
            }
            const data = await response.json();
            if (Array.isArray(data)) {
                allData = [...allData, ...data];
            } else {
                console.warn(`Unexpected response format from ${currentUrl}`);
                break;
            }

            // Check for 'Link' header to get the next page
            const linkHeader = response.headers.get('Link');
            if (linkHeader) {
                const nextMatch = linkHeader.match(/<([^>]+)>;\s*rel="next"/);
                currentUrl = nextMatch ? nextMatch[1] : null;
            } else {
                currentUrl = null;
            }
        }
        return allData;
    };

    // Create headers with optional auth token
    const headers: HeadersInit = {
        'Accept': 'application/vnd.github.v3+json',
    };
    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }

    try {
        // 1. Fetch Basic User Info first
        // If token is provided, we check if the requested username is the authenticated user
        let user: any = null;
        let isAuthenticatedUser = false;

        if (token) {
            const authUserRes = await fetch(`${GITHUB_API_BASE}/user`, { headers });
            if (authUserRes.ok) {
                const authUser = await authUserRes.json();
                if (authUser.login.toLowerCase() === username.toLowerCase()) {
                    user = authUser;
                    isAuthenticatedUser = true;
                }
            }
        }

        if (!user) {
            const userRes = await fetch(`${GITHUB_API_BASE}/users/${username}`, { headers });

            if (userRes.status === 404) {
                throw new Error(`User "${username}" not found. Check the spelling and try again.`);
            }
            if (userRes.status === 401) {
                throw new Error("Invalid GitHub token. Please check your token and try again.");
            }
            if (userRes.status === 403) {
                const rateLimitReset = userRes.headers.get('X-RateLimit-Reset');
                const resetTime = rateLimitReset ? new Date(parseInt(rateLimitReset) * 1000).toLocaleTimeString() : 'soon';
                throw new Error(`API Rate Limit Exceeded. Resets at ${resetTime}. Add a GitHub token for 5000 requests/hour.`);
            }
            if (!userRes.ok) {
                throw new Error(`Failed to fetch user data. (Status: ${userRes.status})`);
            }
            user = await userRes.json();
        }

        // 2. Fire all remaining API calls in PARALLEL for speed ⚡
        // Define contribution data type for proper typing
        type ContribData = {
            contributions: { date: string; count: number }[];
            total: Record<string, number>;
            prCount?: number;
            issueCount?: number;
            reviewCount?: number;
        };

        // Use GraphQL for contributions when token is provided (includes private contributions)
        const contributionsPromise: Promise<ContribData> = token
            ? fetchContributionsWithGraphQL(username, headers, year)
            : fetch(`${CONTRIB_API}/${username}?y=${year}`).then(res => res.ok ? res.json() : { contributions: [], total: {} });

        // Use authenticated endpoint for full repo access (includes org repos) when token is provided
        const reposEndpoint = token
            ? `${GITHUB_API_BASE}/user/repos?per_page=100&sort=pushed&affiliation=owner,collaborator,organization_member&visibility=all`
            : `${GITHUB_API_BASE}/users/${username}/repos?per_page=100&sort=pushed&type=all`;

        const [
            repos,
            contribData,
            eventsRes,
            prSearchRes,
            issueSearchRes,
            reviewSearchRes
        ] = await Promise.all([
            // Repositories (paginated for completeness)
            fetchAllPages(reposEndpoint, headers),
            // Contributions (GraphQL with token for private, or 3rd party for public)
            contributionsPromise,
            // Recent events for time-of-day
            fetch(`${GITHUB_API_BASE}/users/${username}/events?per_page=100`, { headers }),
            // PRs authored in the selected year
            fetch(`${GITHUB_API_BASE}/search/issues?q=author:${username}+type:pr+created:${year}-01-01..${year}-12-31&per_page=1`, { headers }),
            // Issues authored in the selected year
            fetch(`${GITHUB_API_BASE}/search/issues?q=author:${username}+type:issue+created:${year}-01-01..${year}-12-31&per_page=1`, { headers }),
            // PR reviews in the selected year
            fetch(`${GITHUB_API_BASE}/search/issues?q=reviewed-by:${username}+-author:${username}+type:pr+created:${year}-01-01..${year}-12-31&per_page=1`, { headers })
        ]);

        // Process responses
        const events = eventsRes.ok ? await eventsRes.ok && await eventsRes.json() : [];

        let prCount = 0;
        if (prSearchRes.ok) {
            const prData = await prSearchRes.json();
            prCount = prData.total_count || 0;
        }

        let issueCount = 0;
        if (issueSearchRes.ok) {
            const issueData = await issueSearchRes.json();
            issueCount = issueData.total_count || 0;
        }

        let reviewCount = 0;
        if (reviewSearchRes.ok) {
            const reviewData = await reviewSearchRes.json();
            reviewCount = reviewData.total_count || 0;
        }

        return { user, isAuthenticatedUser, repos, contributions: contribData.contributions || [], events: Array.isArray(events) ? events : [], prCount, issueCount, reviewCount };

    } catch (error) {
        console.error("Error generating story:", error);
        throw error;
    }
};

export interface Account { username: string; token?: string }

// One story from one or more GitHub accounts (first is the headline identity) plus optional spend.
export const fetchStory = async (accounts: Account[], spend?: SpendSlice[], year = currentStoryYear()): Promise<GitStoryData> => {
    const slices = await Promise.all(accounts.map(a => fetchGitHubSlice(a.username, a.token, year)));
    return buildStory(slices, spend, year);
};

export const fetchUserStory = async (username: string, token?: string, year = currentStoryYear()): Promise<GitStoryData> => {
    if (username.toLowerCase() === 'demo') {
        return new Promise((resolve) => setTimeout(() => resolve(demoStory(year)), 1500));
    }
    return fetchStory([{ username, token }], undefined, year);
};
