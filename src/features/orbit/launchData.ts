export const launchFeedPath = "/_generated/launches/";
export const refreshInterval = 8 * 60 * 60_000;
export const keepAfterT0 = 2 * 60 * 60_000;
export const launchPrecisions = ["SEC", "MIN", "HR"] as const;
export const launchStatuses = ["Go", "TBC", "In Flight", "Success", "Failure", "Partial Failure", "Deployed"] as const;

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
  precision: typeof launchPrecisions[number];
  status: typeof launchStatuses[number];
  rocket: string;
  mission: string;
  location: string;
  image?: LaunchImage;
};

export type LaunchFeed = { updatedAt: number; launches: Launch[] };
export const photoFile = /^[a-f0-9]{64}\.webp$/;

export function isLaunchFeed(value: unknown): value is LaunchFeed {
  const feed = value as LaunchFeed | null;
  if (!feed || !Number.isSafeInteger(feed.updatedAt) || !Array.isArray(feed.launches)) return false;
  if (!feed.launches.length) return feed.updatedAt >= 0;
  return feed.updatedAt > 0 && feed.launches.every((launch, i) => {
    if (!launch || !Number.isSafeInteger(launch.net) || !Number.isFinite(new Date(launch.net).getTime()) ||
        (i && launch.net < feed.launches[i - 1].net) || !launchPrecisions.includes(launch.precision) || !launchStatuses.includes(launch.status) ||
        ![launch.id, launch.rocket, launch.location, launch.mission].every(s => typeof s === "string") ||
        !launch.rocket || !/^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i.test(launch.id)) return false;
    const image = launch.image;
    return image === undefined || (image && Number.isSafeInteger(image.id) && typeof image.credit === "string" &&
      typeof image.license === "string" && typeof image.source === "string" && image.source.startsWith("https://") &&
      (!image.licenseUrl || (typeof image.licenseUrl === "string" && image.licenseUrl.startsWith("https://"))) &&
      (image.file === undefined || (typeof image.file === "string" && photoFile.test(image.file))));
  });
}

// Keep the earlier flight on screen for its full two hours, even when two launches are close.
export function currentLaunch(launches: Launch[], now: number) {
  return launches.find(launch => now < launch.net + keepAfterT0);
}

export function launchTimer(net: number, now: number) {
  const seconds = Math.abs(Math.floor((now - net) / 1000));
  const pad = (n: number) => String(n).padStart(2, "0");
  const hms = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60];
  return `T${now < net ? "−" : "+"} ${hms.map(pad).join(":")}`;
}
