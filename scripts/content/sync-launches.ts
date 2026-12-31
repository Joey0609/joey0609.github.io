import { mkdir, readFile, readdir, rename, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { siteConfig } from "../../src/config";
import {
  isLaunchFeed, isLaunchHistory, launchFeedPath, photoFile, refreshInterval, type LaunchFeed, type LaunchHistory,
} from "../../src/features/orbit/launchData";
import { cachePhotos } from "./launch-images";
import { readLibrary } from "./launch-library";

const directory = fileURLToPath(new URL("../../public/_generated/launches/", import.meta.url));

async function load(file: string): Promise<unknown> {
  return readFile(file, "utf8").then(JSON.parse).catch(() => null);
}

async function save(file: string, data: LaunchFeed) {
  await writeFile(file + ".tmp", JSON.stringify(data) + "\n");
  await rename(file + ".tmp", file);
}

// The Actions cache may expire. The last published archive is a second, read-only checkpoint.
async function publishedHistory(request: typeof fetch): Promise<unknown> {
  try {
    const url = new URL(launchFeedPath + "history.json", siteConfig.siteUrl);
    const response = await request(url, { redirect: "error", signal: AbortSignal.timeout(10_000) });
    if (response.ok) return await response.json();
  } catch { /* A new site can always backfill directly from LL2. */ }
}

export async function syncLaunches({ dir = directory, request = fetch, now = Date.now(), force = false, offline = false } = {}) {
  const file = path.join(dir, "upcoming.json");
  const archive = path.join(dir, "history.json");
  const legacy = path.join(dir, "index.json");
  const [saved, cached, old] = await Promise.all([load(file), load(archive), load(legacy)]);
  const previous = isLaunchFeed(saved) && saved.updatedAt <= now ? saved : undefined;
  let feed: LaunchFeed = previous ?? (isLaunchFeed(old) && old.updatedAt <= now ? old : { updatedAt: 0, launches: [] });
  let history: LaunchHistory = isLaunchHistory(cached) && cached.updatedAt <= now ? cached : { updatedAt: 0, launches: [], gap: null };
  if (previous && history === cached && (offline || (!force && history.updatedAt === feed.updatedAt &&
      feed.updatedAt > 0 && now - feed.updatedAt < refreshInterval))) return previous;

  if (!offline && !history.updatedAt && dir === directory && process.env.GITHUB_ACTIONS) {
    const published = await publishedHistory(request);
    if (isLaunchHistory(published) && published.updatedAt <= now) history = published;
  }

  await mkdir(dir, { recursive: true });
  if (!offline) {
    try {
      const next = await readLibrary(now, history, request);
      await cachePhotos(dir, next.schedule.launches.filter(l => l.image), feed.launches, request);
      feed = next.schedule;
      history = next.history;
    } catch (error) {
      if (!feed.updatedAt && process.env.GITHUB_ACTIONS) throw error;
      console.warn("Launch Library 2 unavailable; keeping the last schedule.", error);
      if (previous && history === cached) return previous;
    }
  }

  if (!isLaunchFeed(feed) || !isLaunchHistory(history)) throw new Error("Invalid launch data");
  await save(archive, history);
  await save(file, feed);
  if (isLaunchFeed(old)) await unlink(legacy);
  const photos = new Set(feed.launches.flatMap(({ image }) => image?.file ? [image.file] : []));
  // Only retire files owned by this generator, and only after the new manifest is in place.
  for (const entry of await readdir(dir)) {
    if (photoFile.test(entry) && !photos.has(entry)) await unlink(path.join(dir, entry));
  }
  console.log(`Launch Library 2: ${feed.launches.length} scheduled, ${history.launches.length} historical${history.gap ? " (backfill pending)" : ""}, ${photos.size} distinct photos.`);
  return feed;
}

if (import.meta.main) await syncLaunches({ force: true });
