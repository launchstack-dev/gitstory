import type { GitStoryData } from "@/types";

// Anybody's axis ranges (Google Fonts): wdth 50-150, wght 100-900.
export const WDTH_RANGE = [50, 150] as const;
export const WGHT_RANGE = [100, 900] as const;

// Fixed design reference points, not measured population percentiles.
const REF_PEAK_HOURS = [9, 10, 10, 11, 11, 12, 13, 13, 14, 14, 15, 15, 16, 16, 17, 18, 19, 20, 21, 22, 23, 0, 1, 2, 3];
const REF_COMMITS = [0, 20, 60, 120, 200, 300, 450, 600, 800, 1000, 1300, 1700, 2200, 3000, 4500];

// 1 at 2am, 0 at 2pm; wraps around midnight.
const nightness = (hour: number) => {
  const d = Math.abs(hour - 2);
  return 1 - Math.min(d, 24 - d) / 12;
};

// Mid-rank percentile of `value` within `ref`, in (0, 1).
const percentile = (value: number, ref: number[]) => {
  const below = ref.filter(r => r < value).length;
  const equal = ref.filter(r => r === value).length;
  return (below + equal / 2) / ref.length;
};

const REF_NIGHTNESS = REF_PEAK_HOURS.map(nightness);

export function typeProfile(story: Pick<GitStoryData, "productivity" | "totalCommits">) {
  const hour = Number(story?.productivity?.peakHour);
  const commits = Number(story?.totalCommits);
  // Missing or non-finite data lands mid-axis (percentile 0.5) instead of throwing or producing NaN.
  const night = Number.isFinite(hour) && hour >= 0 && hour <= 23 ? percentile(nightness(hour), REF_NIGHTNESS) : 0.5;
  const volume = Number.isFinite(commits) ? percentile(Math.max(0, commits), REF_COMMITS) : 0.5;

  return {
    // Night owls get narrow, early birds wide.
    width: Math.round(WDTH_RANGE[1] - night * (WDTH_RANGE[1] - WDTH_RANGE[0])),
    // Night owls and heavy committers get heavy.
    weight: Math.round(WGHT_RANGE[0] + (night * 0.7 + volume * 0.3) * (WGHT_RANGE[1] - WGHT_RANGE[0])),
  };
}
