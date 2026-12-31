import assert from "node:assert/strict";
import { mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import test, { type TestContext } from "node:test";
import sharp from "sharp";
import {
  canCountDown, currentLaunch, historyStart, isLaunchFeed, isLaunchHistory, launchDay, launchDays, launchTimer,
  photoFile, refreshInterval, type LaunchHistory,
} from "../../src/features/orbit/launchData";
import { readLibrary } from "./launch-library";
import { syncLaunches } from "./sync-launches";

const t0 = Date.parse("2030-01-01T00:00:00Z");
const hour = 3_600_000;
const imageBase = "https://thespacedevs-prod.nyc3.digitaloceanspaces.com/media/images/";
function row(n: number, offset: number, status = "Go", precision = "MIN") {
  return {
    id: `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`, name: `Rocket | Flight ${n}`,
    net: new Date(t0 + hour * offset).toISOString(), status: { abbrev: status }, net_precision: { abbrev: precision },
    rocket: { configuration: { name: "Rocket" } }, mission: { name: `Flight ${n}` }, pad: { name: "Pad", location: { name: "Site" } },
    image: { id: n, image_url: `${imageBase}${n}.jpg`, credit: "Photographer" },
  };
}

const empty: LaunchHistory = { updatedAt: 0, launches: [], gap: null };
function library(rows: { net: string }[], pageSize = 100): typeof fetch {
  return async input => {
    const params = new URL(String(input)).searchParams;
    const start = Date.parse(params.get("net__gte")!);
    const end = params.has("net__lt") ? Date.parse(params.get("net__lt")!) : Infinity;
    const offset = Number(params.get("offset"));
    const ordered = rows.filter(r => Date.parse(r.net) >= start && Date.parse(r.net) < end)
      .sort((a, b) => Date.parse(a.net) - Date.parse(b.net));
    if (params.get("ordering") === "-net") ordered.reverse();
    return Response.json({ count: ordered.length, results: ordered.slice(offset, offset + pageSize) });
  };
}

async function tempDir(t: TestContext) {
  const dir = await mkdtemp(path.join(tmpdir(), "launch-library-test-"));
  t.after(async () => {
    assert.equal(path.dirname(dir), path.resolve(tmpdir()));
    assert.match(path.basename(dir), /^launch-library-test-[a-z0-9]+$/i);
    await rm(dir, { recursive: true, force: true });
  });
  return dir;
}

test("hold the earlier flight until exactly T+2h, even after a reload and with overlapping launches", async () => {
  const results = [row(3, 5), row(2, 1), row(1, 0, "Success"), row(1, 0, "Success"), row(4, -2)];
  const refresh = async (now: number) => (await readLibrary(now, empty, library(results))).schedule.launches;
  const queue = await refresh(t0);
  assert.equal(queue.length, 3);
  for (const [offset, expected] of [[-1, 1], [0, 1], [2 * hour - 1, 1], [2 * hour, 2], [3 * hour, 3]]) {
    const now = t0 + offset;
    assert.equal(currentLaunch(queue, now)?.mission, `Flight ${expected}`);
    if (offset >= 0) assert.equal(currentLaunch(await refresh(now), now)?.mission, `Flight ${expected}`);
  }
  assert.equal(currentLaunch(queue, t0 + 7 * hour), undefined);
  assert.equal(launchTimer(t0, t0 - 1), "T− 00:00:01");
  assert.equal(launchTimer(t0, t0), "T+ 00:00:00");
  assert.equal(launchTimer(t0, t0 + 2 * hour - 1), "T+ 01:59:59");
  assert.equal(launchTimer(t0, t0 - 127 * hour), "T− 127:00:00");
});

test("show known days but never count down to an imprecise, held or TBD launch", async () => {
  const rows = [row(1, 0, "Hold"), row(2, 1, "TBD"), row(3, 2, "TBC", "DAY"), row(4, 3, "Go", "M"),
    row(5, 4, "TBD", "Q1"), { ...row(6, 5, "TBD"), net_precision: null },
    { ...row(7, 6, "TBC"), image: { id: 4, image_url: "https://thespacedevs.com.example.org/unsafe" } },
    { ...row(8, 7), image: null, mission: null, pad: null }];
  const { schedule: { launches } } = await readLibrary(t0, empty, library(rows, 2));
  assert.deepEqual(launches.map(l => l.mission), ["Flight 2", "Flight 3", "Flight 7", "Flight 8"]);
  assert.deepEqual(launches.filter(canCountDown).map(l => l.mission), ["Flight 7", "Flight 8"]);
  assert.equal(currentLaunch(launches, t0)?.mission, "Flight 7");
  assert(launches.every(l => !l.image));
  assert(isLaunchFeed({ updatedAt: t0, launches }));
  assert(!isLaunchFeed({ updatedAt: t0, launches: launches.slice().reverse() }));
  assert(!isLaunchFeed({ updatedAt: t0, launches: [{ ...launches[0], status: "Hold" }] }));
  assert(!isLaunchFeed({ updatedAt: t0, launches: [{ ...launches[0], image: {
    id: 1, credit: "Test", license: "", source: imageBase, file: "../outside.webp",
  } }] }));
  for (const bad of [null, { ...row(5, 4), net: "invalid" }, { ...row(6, 5), rocket: null }]) {
    await assert.rejects(readLibrary(t0, empty, async () => Response.json({ count: 1, results: [bad] })));
  }
});

test("remove a withdrawn time when the official schedule changes to holds and date-only entries", async t => {
  const dir = await tempDir(t);
  const results = [{ ...row(1, 16), image: null }];
  const request = library(results);
  const before = await syncLaunches({ dir, request, now: t0 });
  assert.equal(before.launches.length, 1);
  results[0].status.abbrev = "Hold";
  results.push({ ...row(2, 24, "TBC", "DAY"), image: null });
  const after = await syncLaunches({ dir, request, now: t0 + refreshInterval });
  assert.equal(currentLaunch(after.launches, t0 + refreshInterval), undefined);
  assert.deepEqual(after.launches.map(l => l.precision), ["DAY"]);
  assert.deepEqual(JSON.parse(await readFile(path.join(dir, "upcoming.json"), "utf8")), after);
});

test("shared 8h cache, ID/URL reuse, identical bytes, repair and photo changes", async t => {
  const dir = await tempDir(t);
  const results = [row(1, 10), row(2, 11), row(3, 12), row(4, 13)];
  results[1].image = results[0].image;
  results[2].image.image_url = results[0].image.image_url;
  const jpeg = await sharp({ create: { width: 12, height: 20, channels: 3, background: "blue" } }).jpeg().toBuffer();
  const calls: string[] = [];
  const request: typeof fetch = async input => {
    const url = String(input);
    calls.push(url);
    if (url.startsWith(imageBase)) return new Response(new Uint8Array(jpeg), { headers: { "Content-Type": "image/jpeg" } });
    assert.equal(new URL(url).origin + new URL(url).pathname, "https://ll.thespacedevs.com/2.3.0/launches/");
    return library(results)(input);
  };
  const feed = await syncLaunches({ dir, request, now: t0 });
  assert.equal(Date.parse(new URL(calls[0]).searchParams.get("net__gte")!), t0 - 48 * hour);
  assert.equal(Date.parse(new URL(calls[1]).searchParams.get("net__gte")!), historyStart);
  assert.deepEqual(calls.slice(2).sort(), [imageBase + "1.jpg", imageBase + "4.jpg"]);
  const files = (await readdir(dir)).filter(file => photoFile.test(file));
  assert.equal(files.length, 1);
  assert(feed.launches.every(l => l.image?.file === files[0]));
  const first = path.join(dir, files[0]);
  const expected = await readFile(first);
  calls.length = 0;
  await syncLaunches({ dir, request, now: t0 + refreshInterval - 1 });
  assert.equal(calls.length, 0);
  const next = t0 + refreshInterval;
  await syncLaunches({ dir, request, now: next });
  assert.equal(calls.length, 1);
  await writeFile(first, "bad image");
  const repaired = await syncLaunches({ dir, request, force: true, now: next });
  assert.deepEqual(await readFile(first), expected);
  calls.length = 0;
  results[3].image.image_url = imageBase + "updated.jpg";
  results[0].net = new Date(t0 + 20 * hour).toISOString();
  const changed = await syncLaunches({ dir, request, force: true, now: next });
  assert.equal(repaired.launches[0].mission, "Flight 1");
  assert.equal(changed.launches[0].mission, "Flight 2");
  assert.deepEqual(calls.slice(1), [imageBase + "updated.jpg"]);
});

test("a missing photo keeps the flight; failures never invent a time or overwrite valid data", async t => {
  const dir = await tempDir(t);
  const offline = await syncLaunches({ dir, now: t0, offline: true });
  assert.deepEqual(offline.launches, []);
  const request: typeof fetch = async input => String(input).startsWith(imageBase)
    ? new Response(null, { status: 404 }) : library([row(1, 10)])(input);
  const log = t.mock.method(console, "warn", () => {});
  const live = await syncLaunches({ dir, now: t0, request });
  assert.equal(live.launches[0].image?.file, undefined);
  const file = path.join(dir, "upcoming.json");
  const saved = await readFile(file, "utf8");
  for (const response of [new Response(null, { status: 429 }), Response.json({ results: [] }), Response.json({ bad: true })]) {
    const cached = await syncLaunches({ dir, now: t0 + refreshInterval, request: async () => response });
    assert.equal(cached.updatedAt, t0);
    assert.equal(await readFile(file, "utf8"), saved);
  }
  assert.equal(log.mock.callCount(), 4);
});

test("backfill from January 2020, persist a 429 checkpoint, resume with ties and preserve raw API fields", async t => {
  const dir = await tempDir(t);
  const archive = async (): Promise<LaunchHistory> => JSON.parse(await readFile(path.join(dir, "history.json"), "utf8"));
  const first = { ...row(1, 0, "Success"), net: new Date(historyStart).toISOString(), net_precision: null };
  const rows = [
    { ...first, id: row(9, 0).id, net: new Date(historyStart - 1).toISOString() }, first,
    row(2, -5200, "Failure"), row(3, -5200, "Success"), row(4, -4000, "Partial Failure"),
    row(5, -3000, "Deployed"), row(6, -2000, "Success"), row(7, -1000, "Success"),
    { ...row(8, 48), image: null },
  ];
  const api = library(rows, 3);
  const warn = t.mock.method(console, "warn", () => {});
  let count = 0;
  const request: typeof fetch = async input => ++count === 4 ? new Response(null, { status: 429 }) : api(input);
  await syncLaunches({ dir, now: t0, request });
  const partial = await archive();
  assert(isLaunchHistory(partial) && partial.gap);
  assert.equal(partial.launches.length, 6);
  assert.equal(partial.launches[0].net, historyStart);
  assert.equal(partial.launches[0].precision, null);
  assert.equal(warn.mock.callCount(), 1);
  await syncLaunches({ dir, now: t0 + refreshInterval, request });
  const full = await archive();
  assert(isLaunchHistory(full));
  assert.equal(full.gap, null);
  assert.deepEqual(full.launches.map(l => l.id), rows.slice(1, -1).map(l => l.id));
  assert(full.launches.every(l => !l.image && l.location === "Site" && l.rocket === "Rocket"));
  assert.equal(full.launches[3].status, "Partial Failure");
  assert(!isLaunchHistory({ ...full, launches: [full.launches[0], ...full.launches] }));
  assert(!isLaunchHistory({ ...full, gap: { start: 0, end: t0 } }));
  assert(!isLaunchHistory({ ...full, launches: [{ ...full.launches[0], net: historyStart - 1 }] }));
  assert(!isLaunchHistory({ ...full, launches: [{ ...full.launches[0], status: "Go" }] }));
  assert.deepEqual((await readdir(dir)).sort(), ["history.json", "upcoming.json"]);
  const before = count;
  await syncLaunches({ dir, now: t0 + 2 * refreshInterval, request });
  assert.equal(count - before, 1);
  assert.deepEqual((await archive()).launches, full.launches);
});

test("cap anonymous requests and resume the unscanned interval without redownloading completed pages", async () => {
  const rows = [...Array.from({ length: 1644 }, (_, i) => row(i + 1, i - 2000, "Success")), row(2001, 6)];
  const api = library(rows);
  let requests = 0;
  const request: typeof fetch = async url => { requests++; return api(url); };
  const first = await readLibrary(t0, empty, request);
  assert.equal(requests, 15);
  assert(first.history.gap);
  const next = await readLibrary(t0 + refreshInterval, first.history, request);
  assert.equal(next.history.gap, null);
  assert(requests < 21);
  assert.deepEqual(next.history.launches.map(l => l.id), rows.slice(0, -1).map(l => l.id));
});

test("move confirmed results once after T+2h, never assume a passed NET succeeded, reconcile delays by UUID", async () => {
  const rows = [row(1, 0, "In Flight"), row(2, 0, "TBC"), row(3, 24, "Go")];
  const first = await readLibrary(t0, empty, library(rows));
  assert.equal(first.history.launches.length, 0);
  assert.equal(first.schedule.launches.length, 3);
  rows[0].status.abbrev = "Failure";
  const after = await readLibrary(t0 + 2 * hour, first.history, library(rows));
  assert.deepEqual(after.history.launches.map(l => l.status), ["Failure"]);
  assert.deepEqual(after.schedule.launches.map(l => l.mission), ["Flight 3"]);
  rows[1].net = new Date(t0 + 3 * 24 * hour).toISOString();
  rows[2].status.abbrev = "Hold";
  const delay = await readLibrary(t0 + refreshInterval, after.history, library(rows));
  assert.deepEqual(delay.schedule.launches.map(l => l.id), [rows[1].id]);
  assert.equal(delay.schedule.launches[0].net, Date.parse(rows[1].net));
  const combined = [...launchDays(after.history, first.schedule).values()].flat();
  assert.equal(combined.filter(l => l.id === rows[0].id).length, 1);
  assert.equal(combined.find(l => l.id === rows[0].id)?.status, "Failure");
});

test("a date without a time stays on the published day; exact times move with the viewer's time zone", async () => {
  const entries = [row(1, 0, "TBD", "DAY"), row(2, 0, "Go", "AM"), row(3, 0), row(4, 23)];
  const { schedule } = await readLibrary(t0, empty, library(entries));
  const previous = process.env.TZ;
  try {
    process.env.TZ = "America/Los_Angeles";
    assert.deepEqual(schedule.launches.map(launchDay), [20300101, 20300101, 20291231, 20300101]);
    assert.deepEqual(launchDays(empty, schedule).get(20300101)?.map(l => l.mission), ["Flight 4", "Flight 1", "Flight 2"]);
    process.env.TZ = "Asia/Shanghai";
    assert.deepEqual(schedule.launches.map(launchDay), [20300101, 20300101, 20300101, 20300102]);
    assert.equal(launchDays(empty, schedule, 20300102).has(20300101), false);
    const active = schedule.launches[2];
    assert.deepEqual(launchDays(empty, schedule, 20300102, active.id).get(20300101), [active]);
  } finally {
    if (previous === undefined) delete process.env.TZ;
    else process.env.TZ = previous;
  }
});

test("include distant dates beyond the tenth countdown without caching additional photos", async () => {
  const rows = Array.from({ length: 14 }, (_, i) => row(i + 1, i * 24));
  const { schedule } = await readLibrary(t0, empty, library(rows, 3));
  assert.equal(schedule.launches.length, 14);
  assert.equal(schedule.launches.filter(l => l.image).length, 10);
  assert.equal(launchDays(empty, schedule).size, 14);
});
