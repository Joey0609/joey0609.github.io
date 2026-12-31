import { mkdir, readFile, readdir, rename, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import {
  currentLaunch, isLaunchFeed, keepAfterT0, launchPrecisions, launchStatuses, photoFile, refreshInterval,
  type Launch, type LaunchFeed,
} from "../../src/features/orbit/launchData";
import { cachePhotos, photoSource } from "./launch-images";

const directory = fileURLToPath(new URL("../../public/_generated/launches/", import.meta.url));
const endpoint = "https://ll.thespacedevs.com/2.3.0/launches/";
const timed = z.enum(launchPrecisions);
const name = z.object({ name: z.string().trim() });
const photo = z.object({
  id: z.number().int().positive(), image_url: z.string().nullish(), thumbnail_url: z.string().nullish(),
  credit: z.string().nullish(), license: z.object({ name: z.string(), link: z.string().nullish() }).nullish(),
});
const flight = z.object({
  id: z.uuid(), net: z.iso.datetime({ offset: true }), name: z.string(),
  net_precision: z.object({ abbrev: z.string() }).nullable(),
  status: z.object({ abbrev: z.enum([...launchStatuses, "TBD", "Hold"]) }),
  rocket: z.object({ configuration: z.object({ name: z.string().trim().min(1) }) }), mission: name.nullish(),
  pad: z.object({ name: z.string(), location: name.nullish() }).nullish(),
  image: photo.nullish().catch(null),
});

export function parseLaunches(input: unknown, now: number) {
  const { results } = z.object({ results: z.array(z.unknown()).min(1) }).parse(input);
  const launches = new Map<string, Launch>();
  let recognized = false;
  for (const row of results) {
    const parsed = flight.safeParse(row);
    if (!parsed.success) continue;
    recognized = true;
    const { id, net, name, rocket, mission, pad, status, net_precision, image } = parsed.data;
    // LL2 also represents month/quarter placeholders as midnight. They are not countdowns.
    const precision = timed.safeParse(net_precision?.abbrev);
    const time = Date.parse(net);
    if (!precision.success || status.abbrev === "Hold" || status.abbrev === "TBD" || time + keepAfterT0 <= now) continue;
    const source = photoSource(image?.image_url) ?? photoSource(image?.thumbnail_url);
    const licenseUrl = image?.license?.link;
    launches.set(id, {
      id, net: time, status: status.abbrev, precision: precision.data, rocket: rocket.configuration.name,
      mission: mission?.name || name.split(" | ").slice(1).join(" | "),
      location: pad?.location?.name || pad?.name || "",
      image: image && source ? {
        id: image.id, source, credit: image.credit?.trim() || "", license: image.license?.name || "",
        licenseUrl: licenseUrl?.startsWith("https://") ? licenseUrl : undefined,
      } : undefined,
    });
  }
  // A valid list of holds must retire old countdowns. An unreadable response must not.
  if (!recognized) throw new Error("Unrecognized Launch Library 2 records");
  return [...launches.values()].sort((a, b) => a.net - b.net || a.id.localeCompare(b.id)).slice(0, 10);
}

async function fetchLaunches(now: number, request: typeof fetch) {
  // /upcoming/ drops a rocket at liftoff. One ascending query covers recent AND upcoming flights.
  const url = new URL(endpoint);
  url.search = new URLSearchParams({
    net__gte: new Date(now - keepAfterT0).toISOString(), ordering: "net", limit: "40",
  }).toString();
  const response = await request(url, { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(15_000) });
  if (!response.ok) throw new Error(`Launch Library 2: HTTP ${response.status}`);
  return parseLaunches(await response.json(), now);
}

export async function syncLaunches({ dir = directory, request = fetch, now = Date.now(), force = false, offline = false } = {}) {
  const file = path.join(dir, "index.json");
  const saved: unknown = await readFile(file, "utf8").then(JSON.parse).catch(() => null);
  const previous = isLaunchFeed(saved) && saved.updatedAt <= now ? saved : undefined;
  if (previous && (offline || (!force && previous.updatedAt > 0 && now - previous.updatedAt < refreshInterval &&
      (!previous.launches.length || currentLaunch(previous.launches, now))))) {
    return previous;
  }

  await mkdir(dir, { recursive: true });
  let feed: LaunchFeed = { updatedAt: 0, launches: [] };
  if (!offline) {
    try {
      const launches = await fetchLaunches(now, request);
      await cachePhotos(dir, launches, previous?.launches ?? [], request);
      feed = { updatedAt: now, launches };
    } catch (error) {
      // Never reset the age of a cached schedule, or replace a working deployment with an empty feed.
      if (!previous?.updatedAt && process.env.GITHUB_ACTIONS) throw error;
      console.warn("Launch Library 2 unavailable; keeping the last schedule.", error);
      if (previous) return previous;
    }
  }

  if (!isLaunchFeed(feed)) throw new Error("Invalid launch feed");
  await writeFile(file + ".tmp", JSON.stringify(feed) + "\n");
  await rename(file + ".tmp", file);
  const photos = new Set(feed.launches.flatMap(({ image }) => image?.file ? [image.file] : []));
  // Only retire files owned by this generator, and only after the new manifest is in place.
  for (const entry of await readdir(dir)) {
    if (photoFile.test(entry) && !photos.has(entry)) await unlink(path.join(dir, entry));
  }
  console.log(`Launch Library 2: ${feed.launches.length} timed launches, ${photos.size} distinct photos.`);
  return feed;
}

if (import.meta.main) await syncLaunches({ force: true });
