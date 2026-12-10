import type { GitStoryData } from "@/types";

type Day = GitStoryData["contributions"][number];
const dayMs = 86_400_000;

export function longestRun(contributions: Day[]) {
  const active = [...new Set(contributions.filter(({ count }) => count > 0).map(({ date }) => date))].sort();
  let best: string[] = [], current: string[] = [];
  let last = -Infinity;
  for (const date of active) {
    const time = Date.parse(date);
    if (time - last !== dayMs) current = [];
    current.push(date);
    if (current.length > best.length) best = [...current];
    last = time;
  }
  return best;
}
