/** Use the same year boundary for GitHub requests, UTC calendar cells and links. */
export function currentStoryYear(now = new Date()) {
  return now.getUTCFullYear();
}

export function resolveStoryYear(value: string | string[] | undefined, current = currentStoryYear()) {
  if (typeof value !== "string" || !/^\d{4}$/.test(value)) return current;
  const year = Number(value);
  return year >= 2008 && year <= current ? year : current;
}

export function storyPath(username: string, year?: number) {
  return `/${encodeURIComponent(username)}${year === undefined ? "" : `?year=${year}`}`;
}
