import { execFileSync } from "node:child_process";
import { appendFile, writeFile } from "node:fs/promises";
import { DomUtils, parseDocument } from "htmlparser2";
import { profileConfig, siteConfig } from "../../src/config";
import { DAY, isActivity, lastDay, type ActivityData } from "../../src/features/orbit/activityData";
import fallback from "../../src/features/orbit/activity.json";

const query = `query($login: String!) {
  user(login: $login) {
    contributionsCollection {
      contributionCalendar {
        totalContributions
        weeks { contributionDays { date contributionCount contributionLevel } }
      }
    }
  }
}`;
type Day = { date: string; count: number; level: string };

function compactCalendar(days: Day[], total: number, now: number): ActivityData {
  const data = {
    start: days[0]?.date,
    counts: days.map(day => day.count),
    levels: days.map(day => day.level).join(""),
  };
  if (!isActivity(data) || days.some(day => day.level.length !== 1) || data.counts.reduce((sum, n) => sum + n, 0) !== total) {
    throw new Error("Invalid contribution counts, levels or total");
  }
  const start = Date.parse(data.start);
  if (days.some((day, i) => day.date !== new Date(start + i * DAY).toISOString().slice(0, 10)) ||
      Math.abs(lastDay(data) - Math.floor(now / DAY) * DAY) > DAY) {
    throw new Error("Missing or stale contribution dates");
  }
  return data;
}

// The anonymous calendar matches the dates visitors see, including near midnight.
export function parsePublicCalendar(html: string, now = Date.now()) {
  const { children } = parseDocument(html);
  const heading = DomUtils.getElementById("js-contribution-activity-description", children);
  const total = heading && DomUtils.textContent(heading).trim().match(/^([\d,]+)\s+contributions?\b/i);
  if (!total) throw new Error("Missing contribution total");
  const tips = new Map(DomUtils.findAll(n => n.name === "tool-tip", children)
    .map(n => [n.attribs.for, DomUtils.textContent(n).trim()]));
  const days = DomUtils.findAll(n => n.name === "td" && !!n.attribs["data-date"], children).map(({ attribs }) => {
    const match = tips.get(attribs.id)?.match(/^(No|[\d,]+) contributions?\b/i);
    if (!match) throw new Error("Missing daily contribution count");
    return {
      date: attribs["data-date"],
      count: match[1].toLowerCase() === "no" ? 0 : Number(match[1].replaceAll(",", "")),
      level: attribs["data-level"] ?? "",
    };
  }).sort((a, b) => a.date.localeCompare(b.date));
  return compactCalendar(days, Number(total[1].replaceAll(",", "")), now);
}

type GraphDay = { date: string; contributionCount: number; contributionLevel: string };
type GraphCalendar = { totalContributions: number; weeks: { contributionDays: GraphDay[] }[] };

export function parseGraphCalendar(calendar: GraphCalendar, now = Date.now()) {
  const levels = ["NONE", "FIRST_QUARTILE", "SECOND_QUARTILE", "THIRD_QUARTILE", "FOURTH_QUARTILE"];
  const days = calendar.weeks.flatMap(week => week.contributionDays.map(day => ({
    date: day.date, count: day.contributionCount, level: String(levels.indexOf(day.contributionLevel)),
  })));
  return compactCalendar(days, calendar.totalContributions, now);
}

async function readGitHub() {
  const profile = profileConfig.links.find(link => link.name === "GitHub");
  const login = profile?.url.match(/^https:\/\/github\.com\/([\w-]+)\/?$/i)?.[1];
  if (!login) throw new Error("Missing GitHub profile URL");
  try {
    const response = await fetch(`https://github.com/users/${login}/contributions`, {
      headers: { "Accept-Language": "en-US" }, signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok) throw new Error(`Contribution calendar: HTTP ${response.status}`);
    return parsePublicCalendar(await response.text());
  } catch (error) {
    // Keep scheduled updates working if GitHub changes its public calendar markup.
    if (!process.env.GITHUB_ACTIONS || !process.env.GH_TOKEN) throw error;
    console.warn("::warning::Public calendar unavailable. Using the GitHub GraphQL API.");
    const result = execFileSync("gh", ["api", "graphql", "--hostname", "github.com", "-f", `query=${query}`,
      "-f", `login=${login}`, "--jq", ".data.user.contributionsCollection.contributionCalendar"],
      { encoding: "utf8", timeout: 30_000 });
    return parseGraphCalendar(JSON.parse(result));
  }
}

async function publishedCalendar() {
  try {
    const response = await fetch(new URL("/_generated/activity.json", siteConfig.siteUrl), {
      signal: AbortSignal.timeout(10_000), cache: "no-store",
    });
    if (response.ok) {
      const value: unknown = await response.json();
      if (isActivity(value) && lastDay(value) >= lastDay(fallback) && lastDay(value) <= Date.now() + DAY) {
        return { start: value.start, counts: value.counts, levels: value.levels };
      }
    }
  } catch { /* First deployment or Pages unavailable. */ }
}

async function sync() {
  const scheduled = process.env.GITHUB_EVENT_NAME === "schedule";
  const published = process.env.GITHUB_ACTIONS ? await publishedCalendar() : undefined;
  let data: ActivityData;
  try {
    data = await readGitHub();
    if (lastDay(data) < lastDay(published ?? fallback)) throw new Error("Calendar moved backwards");
  } catch (error) {
    // A failed scheduled refresh must never replace the live site with the repository snapshot.
    if (scheduled || !process.env.GITHUB_ACTIONS) throw error;
    console.warn("::warning::GitHub calendar unavailable. Keeping the last valid contribution data.");
    data = published ?? fallback;
  }
  const json = JSON.stringify(data);
  if (scheduled && json === JSON.stringify(published) && process.env.GITHUB_OUTPUT) {
    await appendFile(process.env.GITHUB_OUTPUT, "unchanged=true\n");
    console.log("Contribution calendar unchanged; skipping redeployment.");
    return;
  }
  await writeFile(new URL("../../src/features/orbit/activity.json", import.meta.url), json + "\n");
  console.log(`GitHub: ${data.counts.length} days through ${new Date(lastDay(data)).toISOString().slice(0, 10)}, ${data.counts.reduce((sum, n) => sum + n, 0)} contributions.`);
}

if (import.meta.main) await sync();
