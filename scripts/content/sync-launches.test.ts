import assert from "node:assert/strict";
import { mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import test, { type TestContext } from "node:test";
import sharp from "sharp";
import { currentLaunch, isLaunchFeed, launchTimer, photoFile, refreshInterval } from "../../src/features/orbit/launchData";
import { parseLaunches, syncLaunches } from "./sync-launches";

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

async function tempDir(t: TestContext) {
  const dir = await mkdtemp(path.join(tmpdir(), "launch-library-test-"));
  t.after(async () => {
    assert.equal(path.dirname(dir), path.resolve(tmpdir()));
    assert.match(path.basename(dir), /^launch-library-test-[a-z0-9]+$/i);
    await rm(dir, { recursive: true, force: true });
  });
  return dir;
}

test("hold the earlier flight until exactly T+2h, even after a reload and with overlapping launches", () => {
  const results = [row(3, 5), row(2, 1), row(1, 0, "Success"), row(1, 0, "Success"), row(4, -2)];
  const queue = parseLaunches({ results }, t0);
  assert.equal(queue.length, 3);
  for (const [offset, expected] of [[-1, 1], [0, 1], [2 * hour - 1, 1], [2 * hour, 2], [3 * hour, 3]]) {
    const now = t0 + offset;
    assert.equal(currentLaunch(queue, now)?.mission, `Flight ${expected}`);
    if (offset >= 0) assert.equal(currentLaunch(parseLaunches({ results }, now), now)?.mission, `Flight ${expected}`);
  }
  assert.equal(currentLaunch(queue, t0 + 7 * hour), undefined);
  assert.equal(launchTimer(t0, t0 - 1), "T− 00:00:01");
  assert.equal(launchTimer(t0, t0), "T+ 00:00:00");
  assert.equal(launchTimer(t0, t0 + 2 * hour - 1), "T+ 01:59:59");
  assert.equal(launchTimer(t0, t0 - 127 * hour), "T− 127:00:00");
});

test("exclude imprecise, held and invalid records; do not substitute a rocket or photo", () => {
  const rows = [row(1, 0, "Hold"), row(2, 1, "TBD"), row(3, 2, "TBC", "DAY"), row(4, 3, "Go", "M"),
    { ...row(5, 4), net: "invalid" }, { ...row(6, 5), rocket: null }, null,
    { ...row(7, 6, "TBC"), image: { id: 4, image_url: "https://thespacedevs.com.example.org/unsafe" } },
    { ...row(8, 7), image: null, mission: null, pad: null }];
  const launches = parseLaunches({ results: rows }, t0);
  assert.deepEqual(launches.map(l => l.mission), ["Flight 7", "Flight 8"]);
  assert(launches.every(l => !l.image));
  assert(isLaunchFeed({ updatedAt: t0, launches }));
  assert(!isLaunchFeed({ updatedAt: t0, launches: launches.slice().reverse() }));
  assert(!isLaunchFeed({ updatedAt: t0, launches: [{ ...launches[0], status: "Hold" }] }));
  assert(!isLaunchFeed({ updatedAt: t0, launches: [{ ...launches[0], image: {
    id: 1, credit: "Test", license: "", source: imageBase, file: "../outside.webp",
  } }] }));
  assert.throws(() => parseLaunches({ error: "rate limited" }, t0));
  assert.throws(() => parseLaunches({ results: [null, { net: "missing" }] }, t0));
});

test("remove a withdrawn time when the official schedule changes to holds and date-only entries", async t => {
  const dir = await tempDir(t);
  const results = [{ ...row(1, 16), image: null }];
  const request = async () => Response.json({ results });
  const before = await syncLaunches({ dir, request, now: t0 });
  assert.equal(before.launches.length, 1);
  results[0].status.abbrev = "Hold";
  results.push({ ...row(2, 24, "TBC", "DAY"), image: null });
  const after = await syncLaunches({ dir, request, now: t0 + refreshInterval });
  assert.deepEqual(after, { updatedAt: t0 + refreshInterval, launches: [] });
  assert.deepEqual(JSON.parse(await readFile(path.join(dir, "index.json"), "utf8")), after);
});

test("one shared API call per 8h; warm cache, ID/URL reuse, identical bytes, repair and photo changes", async t => {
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
    return Response.json({ results });
  };
  const feed = await syncLaunches({ dir, request, now: t0 });
  assert.equal(Date.parse(new URL(calls[0]).searchParams.get("net__gte")!), t0 - 2 * hour);
  assert.deepEqual(calls.slice(1).sort(), [imageBase + "1.jpg", imageBase + "4.jpg"]);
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
    ? new Response(null, { status: 404 }) : Response.json({ results: [row(1, 10)] });
  const log = t.mock.method(console, "warn", () => {});
  const live = await syncLaunches({ dir, now: t0, request });
  assert.equal(live.launches[0].image?.file, undefined);
  const file = path.join(dir, "index.json");
  const saved = await readFile(file, "utf8");
  for (const response of [new Response(null, { status: 429 }), Response.json({ results: [] }), Response.json({ bad: true })]) {
    const cached = await syncLaunches({ dir, now: t0 + refreshInterval, request: async () => response });
    assert.equal(cached.updatedAt, t0);
    assert.equal(await readFile(file, "utf8"), saved);
  }
  assert.equal(log.mock.callCount(), 4);
});
