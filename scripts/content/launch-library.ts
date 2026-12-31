import { z } from "zod";
import {
  canCountDown, dateOnly, hasLaunched, historyStart, keepAfterT0, launchPrecisions, launchStatuses,
  type Launch, type LaunchHistory,
} from "../../src/features/orbit/launchData";
import { photoSource } from "./launch-images";

const endpoint = "https://ll.thespacedevs.com/2.3.0/launches/";
const pageSize = 100;
const day = 86_400_000;
const precision = z.enum(launchPrecisions);
const name = z.object({ name: z.string().trim() });
const photo = z.object({
  id: z.number().int().positive(), image_url: z.string().nullish(), thumbnail_url: z.string().nullish(),
  credit: z.string().nullish(), license: z.object({ name: z.string(), link: z.string().nullish() }).nullish(),
});
const flight = z.object({
  id: z.uuid(), net: z.iso.datetime({ offset: true }).transform(Date.parse), name: z.string(),
  net_precision: z.object({ abbrev: z.string() }).nullable(),
  status: z.object({ abbrev: z.enum([...launchStatuses, "Hold"]) }),
  rocket: z.object({ configuration: z.object({ name: z.string().trim().min(1) }) }), mission: name.nullish(),
  pad: z.object({ name: z.string(), location: name.nullish() }).nullish(),
  image: photo.nullish().catch(null),
});
const page = z.object({ count: z.number().int().nonnegative(), results: z.array(flight) });
type Flight = z.infer<typeof flight>;

function record(row: Flight): Launch | undefined {
  const { net, status, net_precision, rocket, mission, pad } = row;
  if (net < historyStart || status.abbrev === "Hold") return;
  // A month, quarter or year is often encoded as midnight on an arbitrary day.
  const exact = precision.safeParse(net_precision?.abbrev);
  if (!exact.success && (net_precision !== null || !hasLaunched({ status: status.abbrev }))) return;
  return {
    id: row.id, net, status: status.abbrev, precision: exact.data ?? null, rocket: rocket.configuration.name,
    mission: mission?.name || row.name.split(" | ").slice(1).join(" | "),
    location: pad?.location?.name || pad?.name || "",
  };
}

function attachPhoto(launch: Launch, { image }: Flight) {
  const source = photoSource(image?.image_url) ?? photoSource(image?.thumbnail_url);
  if (!image || !source) return;
  const link = image.license?.link;
  launch.image = {
    id: image.id, source, credit: image.credit?.trim() || "", license: image.license?.name || "",
    licenseUrl: link?.startsWith("https://") ? link : undefined,
  };
}

const byTime = (a: Launch, b: Launch) => a.net - b.net || a.id.localeCompare(b.id);

export async function readLibrary(now: number, history: LaunchHistory, request: typeof fetch) {
  // The anonymous tier allows 15 requests per hour. Always finish the live schedule first.
  let remaining = 15;
  async function read(start: number, offset = 0, end?: number, reverse = false) {
    if (!remaining) throw new Error("Launch Library 2 request budget reached");
    remaining--;
    const url = new URL(endpoint);
    url.searchParams.set("net__gte", new Date(start).toISOString());
    if (end !== undefined) url.searchParams.set("net__lt", new Date(end).toISOString());
    url.searchParams.set("ordering", reverse ? "-net" : "net");
    url.searchParams.set("limit", String(pageSize));
    if (offset) url.searchParams.set("offset", String(offset));
    const response = await request(url, { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(25_000) });
    if (!response.ok) throw new Error(`Launch Library 2: HTTP ${response.status}`);
    const { results, count } = page.parse(await response.json());
    if ((!results.length && count > offset) || results.some((row, i) => row.net < start || (end !== undefined && row.net >= end) ||
        (i && (reverse ? row.net > results[i - 1].net : row.net < results[i - 1].net)))) {
      throw new Error("Inconsistent Launch Library 2 page");
    }
    return { results, more: offset + results.length < count };
  }

  // Recheck recent outcomes, including missed builds and the two-hour handoff window.
  const since = Math.max(historyStart, Math.min(now - 2 * day, (history.updatedAt || now) - keepAfterT0));
  const live = new Map<string, Flight>();
  for (let offset = 0; ; ) {
    const { results, more } = await read(since, offset);
    for (const row of results) live.set(row.id, row);
    if (!more) break;
    offset += results.length;
  }
  if (!live.size) throw new Error("Empty Launch Library 2 schedule");
  const archived = new Map(history.launches.map(launch => [launch.id, launch]));
  const upcoming: Launch[] = [];
  for (const row of live.values()) {
    archived.delete(row.id);
    const launch = record(row);
    if (!launch) continue;
    if (hasLaunched(launch) && launch.net <= now && (!canCountDown(launch) || launch.net + keepAfterT0 <= now)) {
      archived.set(launch.id, launch);
    } else if (launch.net + (dateOnly(launch) ? 2 * day : keepAfterT0) > now) {
      upcoming.push(launch);
    }
  }
  upcoming.sort(byTime);
  for (const launch of upcoming.filter(canCountDown).slice(0, 10)) attachPhoto(launch, live.get(launch.id)!);

  // Anchor the first year, then work backwards from the present. Persist the unscanned
  // interval, overlapping one instant at each boundary so tied NETs cannot lose a flight.
  let gap = history.updatedAt || since === historyStart ? history.gap : { start: historyStart, end: since };
  while (gap && remaining) {
    try {
      const reverse = gap.start !== historyStart;
      const { results, more } = await read(gap.start, 0, gap.end, reverse);
      for (const row of results) {
        const launch = record(row);
        if (launch && hasLaunched(launch) && !live.has(row.id)) archived.set(row.id, launch);
      }
      if (!more) { gap = null; break; }
      const boundary = results[results.length - 1].net;
      const next = reverse ? { ...gap, end: boundary + 1 } : { ...gap, start: boundary };
      if (next.start === gap.start && next.end === gap.end) throw new Error("History cursor did not advance");
      gap = next;
    } catch (error) {
      console.warn("Launch history paused; the next sync will resume.", error);
      break;
    }
  }
  return {
    schedule: { updatedAt: now, launches: upcoming },
    history: { updatedAt: now, launches: [...archived.values()].sort(byTime), gap },
  };
}
