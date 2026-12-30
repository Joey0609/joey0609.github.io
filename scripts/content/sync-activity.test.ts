import assert from "node:assert/strict";
import test from "node:test";
import { DAY, isActivity, lastDay } from "../../src/features/orbit/activityData";
import { parseGraphCalendar, parsePublicCalendar } from "./sync-activity";

const first = Date.parse("2023-12-31");
const date = (i: number) => new Date(first + i * DAY).toISOString().slice(0, 10);
const levels = ["NONE", "FIRST_QUARTILE", "SECOND_QUARTILE", "THIRD_QUARTILE", "FOURTH_QUARTILE"];

function calendar(length: number) {
  const days = Array.from({ length }, (_, i) => ({
    date: date(i), contributionLevel: levels[i % 5], contributionCount: i % 5,
  }));
  return {
    totalContributions: days.reduce((sum, d) => sum + d.contributionCount, 0),
    weeks: Array.from({ length: Math.ceil(length / 7) }, (_, i) => ({ contributionDays: days.slice(i * 7, i * 7 + 7) })),
  };
}

test("the public calendar pairs tooltips by id and sorts weekday rows by date", () => {
  const rows = Array.from({ length: 366 }, (_, i) => {
    const count = i === 0 ? "No contributions" : i === 1 ? "1 contribution" : "3 contributions";
    return `<td id="d${i}" data-date="${date(i)}" data-level="${Math.min(i, 2)}"></td><tool-tip for="d${i}">${count} on a date</tool-tip>`;
  });
  const html = `<h2 id="js-contribution-activity-description">1,093 contributions in the last year</h2>${rows.reverse().join("")}`;
  const now = first + 365 * DAY;
  const parsed = parsePublicCalendar(html, now);
  assert.equal(parsed.start, date(0));
  assert.equal(lastDay(parsed), now);
  assert.deepEqual(parsed.counts.slice(0, 3), [0, 1, 3]);
  assert.equal(parsed.levels, "01" + "2".repeat(364));
  assert.throws(() => parsePublicCalendar(html.replace("1,093", "0"), now));
  assert.throws(() => parsePublicCalendar(html.replace('for="d0"', 'for="missing"'), now));
});

test("the API calendar spans partial weeks, leap day and a new year", () => {
  for (const n of [365, 366, 368, 371]) {
    const now = first + (n - 1) * DAY;
    const data = parseGraphCalendar(calendar(n), now);
    assert.equal(lastDay(data), now);
    assert.equal(data.levels.slice(0, 5), "01234");
    assert.equal(data.counts.length, n);
  }
});

test("reject gaps, unknown levels, bad totals, wrong weekday and stale or malformed feeds", () => {
  const c = calendar(371);
  const now = first + 370 * DAY;
  const data = parseGraphCalendar(c, now);
  assert.throws(() => parseGraphCalendar(c, now + 2 * DAY));
  assert.throws(() => parseGraphCalendar({ ...c, totalContributions: -1 }, now));
  const day = c.weeks[1].contributionDays[0];
  day.date = date(8);
  assert.throws(() => parseGraphCalendar(c, now));
  day.date = date(7);
  day.contributionLevel = "UNKNOWN";
  assert.throws(() => parseGraphCalendar(c, now));
  for (const invalid of [null, {}, { ...data, start: date(1) }, { ...data, start: "2026-02-30" },
    { ...data, counts: [] }, { ...data, counts: data.counts.map(n => -n) }, { ...data, levels: "0".repeat(371) }]) {
    assert.equal(isActivity(invalid), false);
  }
});
