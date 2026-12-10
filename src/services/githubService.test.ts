import { test, expect, afterEach } from "bun:test";
import { fetchUserStory } from "@/services/githubService";

// Characterization test: pins fetchUserStory's output against canned GitHub responses.
// Run with TZ=UTC (see "test" script) because the output uses local time.
const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});

const json = (body: unknown, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status: 200, headers });

const repo = (name: string, stars: number, language: string) => ({
  name,
  description: `${name} desc`,
  stargazers_count: stars,
  forks_count: 1,
  language,
  topics: ["t1"],
  html_url: `https://github.com/octo/${name}`,
  size: 500,
  pushed_at: "2025-06-01T00:00:00Z",
  created_at: "2024-01-01T00:00:00Z",
  updated_at: "2025-06-01T00:00:00Z",
  fork: false,
});

function stubGitHub(year = 2025) {
  const days = [1, 2, 3, 5, 6].map(day => `${year}-01-0${day}`);
  const counts = [3, 5, 2, 0, 4];
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    if (url.endsWith("/graphql"))
      return json({
        data: {
          user: {
            contributionsCollection: {
              contributionCalendar: {
                totalContributions: 14,
                weeks: [{ contributionDays: days.map((date, i) => ({ date, contributionCount: counts[i] })) }],
              },
              totalPullRequestContributions: 4,
              totalIssueContributions: 2,
              totalPullRequestReviewContributions: 1,
            },
          },
        },
      });
    if (url.includes("jogruber"))
      return json({ contributions: days.map((date, i) => ({ date, count: counts[i] })), total: { [year]: 14 } });
    if (url.endsWith("/user"))
      return json({ login: "octo", avatar_url: "a", followers: 1, following: 2, public_repos: 3, total_private_repos: 4, created_at: "2020-01-01T00:00:00Z" });
    if (url.includes("/users/octo/events"))
      return json([{ created_at: "2025-03-01T22:10:00Z" }, { created_at: "2025-03-02T23:10:00Z" }]);
    if (url.includes("/users/octo/repos") || url.includes("/user/repos"))
      return json([repo("alpha", 10, "TypeScript"), repo("beta", 3, "Rust"), repo("gamma", 1, "TypeScript")]);
    if (url.includes("/users/octo"))
      return json({ login: "octo", avatar_url: "a", followers: 1, following: 2, public_repos: 3, created_at: "2020-01-01T00:00:00Z" });
    if (url.includes("search/issues")) return json({ total_count: url.includes("type:issue") ? 2 : 4 });
    throw new Error(`unstubbed fetch ${url} ${init?.method ?? ""}`);
  }) as typeof fetch;
}

test("public user", async () => {
  stubGitHub();
  expect(await fetchUserStory("octo", undefined, 2025)).toMatchSnapshot();
});

test("authenticated user", async () => {
  stubGitHub();
  expect(await fetchUserStory("octo", "tok", 2025)).toMatchSnapshot();
});

test("demo user returns mock data", async () => {
  const d = await fetchUserStory("demo");
  expect(d.username).toBe("creative-dev");
});

test("default public story requests the current edition", async () => {
  const year = new Date().getUTCFullYear();
  stubGitHub(year);
  const base = globalThis.fetch;
  const requests: string[] = [];
  globalThis.fetch = (async (input, init) => {
    requests.push(String(input));
    return base(input, init);
  }) as typeof fetch;
  const story = await fetchUserStory("octo");
  expect(story.year).toBe(year);
  expect(story.totalCommits).toBe(14);
  expect(story.contributions[0]?.date).toBe(`${year}-01-01`);
  expect(requests).toContain(`https://github-contributions-api.jogruber.de/v4/octo?y=${year}`);
  expect(requests.filter(url => url.includes("search/issues"))).toHaveLength(3);
  expect(requests.filter(url => url.includes("search/issues")).every(url => url.includes(`created:${year}-01-01..${year}-12-31`))).toBe(true);
});

test("demo defaults to the current edition, including its activity dates", async () => {
  const story = await fetchUserStory("demo");
  const year = new Date().getUTCFullYear();
  expect(story.year).toBe(year);
  expect(story.contributions[0]?.date).toBe(`${year}-01-01`);
  expect(story.contributions.at(-1)?.date).toBe(`${year}-12-31`);
});

test("an explicitly selected historical year bounds the authenticated contribution query", async () => {
  stubGitHub(2024);
  const base = globalThis.fetch;
  let graphQL = "";
  globalThis.fetch = (async (input, init) => {
    if (String(input).endsWith("/graphql")) graphQL = String(init?.body ?? "");
    return base(input, init);
  }) as typeof fetch;
  const story = await fetchUserStory("octo", "test-token", 2024);
  expect(story.year).toBe(2024);
  expect(story.totalCommits).toBe(14);
  expect(graphQL).toContain("2024-01-01T00:00:00Z");
  expect(graphQL).toContain("2024-12-31T23:59:59Z");
});
