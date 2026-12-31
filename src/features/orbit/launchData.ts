export const launchFeedPath = "/_generated/launches/";
export const firstLaunchYear = 2020;
export const historyStart = Date.UTC(firstLaunchYear, 0, 1);
export const refreshInterval = 8 * 60 * 60_000;
export const keepAfterT0 = 2 * 60 * 60_000;
export const launchPrecisions = ["SEC", "MIN", "HR", "AM", "PM", "DAY"] as const;
export const launchStatuses = ["Go", "TBC", "TBD", "In Flight", "Success", "Failure", "Partial Failure", "Deployed"] as const;

export type LaunchImage = {
  id: number;
  source: string;
  credit: string;
  license: string;
  licenseUrl?: string;
  file?: string;
};

export type Launch = {
  id: string;
  net: number; // Launch Library's NET in UTC milliseconds, never a visitor-local date string.
  precision: typeof launchPrecisions[number] | null; // LL2 lacks precision metadata on many early flights.
  status: typeof launchStatuses[number];
  rocket: string;
  mission: string;
  location: string;
  image?: LaunchImage;
};

export type LaunchFeed = { updatedAt: number; launches: Launch[] };
export type LaunchHistory = LaunchFeed & { gap: { start: number; end: number } | null };
export const photoFile = /^[a-f0-9]{64}\.webp$/;

export function hasLaunched({ status }: Pick<Launch, "status">) {
  return status === "In Flight" || status === "Deployed" || status === "Success" || status === "Failure" || status === "Partial Failure";
}

export function dateOnly({ precision }: Launch) {
  return precision === "DAY" || precision === "AM" || precision === "PM";
}

export function canCountDown(launch: Launch) {
  return launch.precision !== null && !dateOnly(launch) && launch.status !== "TBD";
}

export function isLaunchFeed(value: unknown): value is LaunchFeed {
  const feed = value as LaunchFeed | null;
  if (!feed || !Number.isSafeInteger(feed.updatedAt) || !Array.isArray(feed.launches)) return false;
  if (!feed.launches.length) return feed.updatedAt >= 0;
  const seen = new Set<string>();
  return feed.updatedAt > 0 && feed.launches.every((launch, i) => {
    if (!launch || !Number.isSafeInteger(launch.net) || launch.net < historyStart || !Number.isFinite(new Date(launch.net).getTime()) ||
        (i && launch.net < feed.launches[i - 1].net) || !launchStatuses.includes(launch.status) ||
        (launch.precision === null ? !hasLaunched(launch) : !launchPrecisions.includes(launch.precision)) ||
        ![launch.id, launch.rocket, launch.location, launch.mission].every(s => typeof s === "string") ||
        !launch.rocket || seen.has(launch.id) || !/^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i.test(launch.id)) return false;
    seen.add(launch.id);
    const image = launch.image;
    return image === undefined || (image && Number.isSafeInteger(image.id) && typeof image.credit === "string" &&
      typeof image.license === "string" && typeof image.source === "string" && image.source.startsWith("https://") &&
      (!image.licenseUrl || (typeof image.licenseUrl === "string" && image.licenseUrl.startsWith("https://"))) &&
      (image.file === undefined || (typeof image.file === "string" && photoFile.test(image.file))));
  });
}

export function isLaunchHistory(value: unknown): value is LaunchHistory {
  if (!isLaunchFeed(value)) return false;
  const { gap, updatedAt, launches } = value as LaunchHistory;
  return (gap === null || (!!gap && Number.isSafeInteger(gap.start) && Number.isSafeInteger(gap.end) &&
    gap.start >= historyStart && gap.end > gap.start && gap.end <= updatedAt)) &&
    launches.every(launch => hasLaunched(launch) && launch.net <= updatedAt && !launch.image);
}

// Keep the earlier flight on screen for its full two hours, even when two launches are close.
export function currentLaunch(launches: Launch[], now: number) {
  return launches.find(launch => canCountDown(launch) && now < launch.net + keepAfterT0);
}

export function localDay(date: Date) {
  return date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate();
}

// Calendar keys use local time for instants. A date without an hour has no time zone to convert.
export function launchDay(launch: Launch) {
  const date = new Date(launch.net);
  if (dateOnly(launch)) return date.getUTCFullYear() * 10000 + (date.getUTCMonth() + 1) * 100 + date.getUTCDate();
  return localDay(date);
}

export function launchDays(history?: LaunchHistory, schedule?: LaunchFeed, today = 0, currentId?: string) {
  // Pages can serve two different deployment generations during a refresh. Newer UUIDs win.
  const byId = new Map<string, Launch>();
  const feeds = [history, schedule].sort((a, b) => (a?.updatedAt ?? 0) - (b?.updatedAt ?? 0));
  for (const feed of feeds) for (const launch of feed?.launches ?? []) byId.set(launch.id, launch);
  const days = new Map<number, Launch[]>();
  for (const launch of byId.values()) {
    const key = launchDay(launch);
    // Don't show yesterday's unconfirmed plans as history; keep an active T+ across midnight.
    if (key < today && launch.id !== currentId && !hasLaunched(launch)) continue;
    const group = days.get(key);
    if (group) group.push(launch);
    else days.set(key, [launch]);
  }
  for (const group of days.values()) {
    if (group.length > 1) group.sort((a, b) => Number(dateOnly(a)) - Number(dateOnly(b)) || a.net - b.net);
  }
  return days;
}

export function launchTimer(net: number, now: number) {
  const seconds = Math.abs(Math.floor((now - net) / 1000));
  const pad = (n: number) => String(n).padStart(2, "0");
  const hms = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60];
  return `T${now < net ? "−" : "+"} ${hms.map(pad).join(":")}`;
}
