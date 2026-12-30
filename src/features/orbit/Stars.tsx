import { useEffect, useState } from "react";
import type { ProjectSummary } from "../../lib/content-types";
import { OrbitIcon } from "./OrbitIcon";

// The same repository can appear in both the carousel and the project grid.
const requests = new Map<string, { expires: number; result: Promise<number | undefined> }>();
const hour = 3_600_000;
const valid = (value: unknown): value is number => typeof value === "number" && Number.isSafeInteger(value) && value >= 0;

function starCount(repo: string) {
  const key = `orbit-stars:${repo}`;
  const pending = requests.get(repo);
  if (pending && pending.expires > Date.now()) return pending.result;
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? "null");
    if (valid(saved?.count) && valid(saved.at) && saved.at <= Date.now() && Date.now() - saved.at < hour) {
      return Promise.resolve<number>(saved.count);
    }
  } catch { /* Storage is optional. */ }
  const result = (async () => {
    try {
      const response = await fetch(`https://api.github.com/repos/${repo}`, {
        signal: AbortSignal.timeout(4500), referrerPolicy: "no-referrer", credentials: "omit",
      });
      if (!response.ok) return;
      const { full_name, stargazers_count: count } = await response.json();
      if (typeof full_name !== "string" || full_name.toLowerCase() !== repo || !valid(count)) return;
      try { localStorage.setItem(key, JSON.stringify({ at: Date.now(), count })); } catch { /* private mode */ }
      return count;
    } catch { /* The published value remains available offline. */ }
  })();
  const entry = { result, expires: Date.now() + hour };
  requests.set(repo, entry);
  void result.then(value => { if (value === undefined) entry.expires = Date.now() + 60_000; });
  return result;
}

export function Stars({ project }: { project: ProjectSummary }) {
  const url = project.projectLinks?.find(link => link.icon === "github")?.url;
  const repo = /^https:\/\/github\.com\/([\w-]+\/[\w.-]+)\/?$/i.exec(url ?? "")?.[1].toLowerCase();
  const [live, setLive] = useState<{ repo: string; count: number }>();
  useEffect(() => {
    if (!repo) return;
    let active = true;
    void starCount(repo).then(count => { if (active && valid(count)) setLive({ repo, count }); });
    return () => { active = false; };
  }, [repo]);
  const count = live && live.repo === repo ? live.count : project.featured?.stars;
  return count === undefined ? null : <span className="orbit-stars" title="GitHub Stars">
    <OrbitIcon name="star" size="1.1em"/><span className="sr-only">GitHub Stars: </span>{count.toLocaleString("en-US")}
  </span>;
}
