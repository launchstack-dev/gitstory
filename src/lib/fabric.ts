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

export function currentRun(contributions: Day[], now = new Date()) {
  const counts = new Map(contributions.map(({ date, count }) => [date, count]));
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const last = contributions.map(({ date }) => Date.parse(date)).filter(t => t <= today);
  let day = Math.max(...last);
  let length = 0;
  while (Number.isFinite(day) && (counts.get(new Date(day).toISOString().slice(0, 10)) ?? 0) > 0) {
    length++;
    day -= dayMs;
  }
  return length;
}

export const FABRIC_WIDTH = 530;
export const FABRIC_HEIGHT = 70;

export function fabricForYear(year: number, contributions: Day[]) {
  const start = Date.UTC(year, 0, 1), end = Date.UTC(year + 1, 0, 1);
  const countByDate = new Map(contributions.map(c => [c.date, c.count]));
  const days = Array.from({ length: (end - start) / dayMs }, (_, i) => {
    const date = new Date(start + i * dayMs).toISOString().slice(0, 10);
    return { date, count: countByDate.get(date) ?? 0 };
  });
  const lit = new Set(longestRun(days));
  return days.map((day, i) => {
    const week = Math.floor(i / 7), weekday = i % 7;
    const x = week * 10 + 5, y = weekday * 10 + 5;
    const reach = day.count > 0 ? Math.min(4.8, 2 + Math.log2(day.count + 1) * 0.63) : 1.25;
    // Alternate the long thread each diagonal to form the twill.
    const warp = (week + weekday) % 4 < 2;
    const rx = warp ? reach : reach * 0.57, ry = warp ? reach * 0.57 : reach;
    return { ...day, x, y, rx, ry, warp, lit: lit.has(day.date) };
  });
}
