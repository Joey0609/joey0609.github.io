import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { useI18n } from "../../i18n/LocaleProvider";
import { profileConfig } from "../../config";
import { Icon } from "../../ui/Icon";
import { OrbitIcon } from "./OrbitIcon";
import initial from "./activity.json";
import { DAY, isActivity, lastDay, type ActivityData } from "./activityData";

const feed = import.meta.env.DEV ? "/src/features/orbit/activity.json" : "/_generated/activity.json";
const github = profileConfig.links.find(link => link.name === "GitHub");
const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function useActivity() {
  const [data, setData] = useState<ActivityData>(initial);
  useEffect(() => {
    let request: AbortController | undefined;
    async function refresh() {
      if (document.hidden) return;
      request?.abort();
      const { signal } = request = new AbortController();
      try {
        const response = await fetch(feed, { cache: "no-cache", signal });
        if (!response.ok) return;
        const next: unknown = await response.json();
        if (!signal.aborted && isActivity(next)) {
          setData(current => lastDay(next) < lastDay(current) || JSON.stringify(current) === JSON.stringify(next) ? current : next);
        }
      } catch { /* Keep the prerendered or most recent working calendar. */ }
    }
    void refresh();
    const timer = window.setInterval(refresh, 15 * 60_000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      request?.abort();
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);
  return data;
}

function buildGrid(data: ActivityData) {
  const start = Date.parse(data.start);
  const days = data.counts.map((count, i) => {
    const date = new Date(start + DAY * i);
    return { count, date: date.toISOString().slice(0, 10).replaceAll("-", "."), month: date.getUTCDate() === 1 ? date.getUTCMonth() + 1 : 0, level: data.levels[i], i };
  });
  // Keep whole weeks on each mobile row and leave room for the month names at the edges.
  const split = Math.floor(days.length / 14) * 7;
  const halves = [days.slice(0, split), days.slice(split)];
  const months = days.filter(d => d.month).map(d => {
    const week = Math.floor(d.i / 7);
    return { ...d, week: week === split / 7 - 1 ? week + 1 : week };
  });
  const rows = halves.map(half => {
    const weeks = Math.ceil(half.length / 7);
    const offset = half[0].i / 7;
    const labels = months.filter(m => m.week >= offset && m.week < offset + weeks - 1)
      .map(m => ({ ...m, column: Math.min(weeks - 2, m.week - offset + 1) }));
    return { half, weeks, labels };
  });
  return { days, rows, total: data.counts.reduce((sum, n) => sum + n, 0) };
}

export function Activity() {
  const { text, locale } = useI18n();
  const data = useActivity();
  const { days, rows, total } = useMemo(() => buildGrid(data), [data]);
  const last = days.length - 1;
  const [selected, setSelected] = useState<string | null>(null);
  const contribution = (n: number) => text("次贡献", "次貢獻", n === 1 ? "contribution" : "contributions");
  const value = selected === null ? last : Math.max(0, days.findIndex(d => d.date === selected));
  const day = days[value];
  const description = `${day.date} · ${day.count} ${contribution(day.count)}`;
  return <div className="orbit-activity orbit-glass">
    <div className="activity-info">
      <a href={github?.url} target="_blank" rel="noreferrer"><Icon name="github" size={27}/>GitHub<OrbitIcon name="go" size=".8em"/></a>
      <p><b>{total}</b> {contribution(total)}</p><small>{days[0].date} – {days[last].date}</small>
    </div>
    <div className="activity-plot" role="slider" aria-label={text("每日贡献", "每日貢獻", "Daily contributions")} tabIndex={0}
      aria-valuemin={0} aria-valuemax={last} aria-valuenow={value} aria-valuetext={description}
      onBlur={() => setSelected(null)} onFocus={() => setSelected(current => current ?? days[last].date)}
      onPointerLeave={e => { if (e.pointerType === "mouse" && !e.currentTarget.matches(":focus-visible")) setSelected(null); }}
      onKeyDown={event => {
        const jumps: Record<string, number> = { ArrowLeft: -7, ArrowRight: 7, ArrowUp: -1, ArrowDown: 1, PageUp: -28, PageDown: 28, Home: -value, End: last - value };
        if (!Object.hasOwn(jumps, event.key)) return;
        event.preventDefault();
        setSelected(days[Math.max(0, Math.min(last, value + jumps[event.key]))].date);
      }}>
      <div className="activity-weeks">{rows.map(({ half, weeks, labels }) => <div className="activity-half" key={half[0].date} style={{ "--weeks": weeks } as CSSProperties} aria-hidden="true">
        <div className="activity-months">{labels.map(d => <span key={d.date} style={{ gridColumnStart: d.column }}>{locale === "en" ? monthNames[d.month - 1] : `${d.month}月`}</span>)}</div>
        <div className="activity-days">
          <div className="weekday-labels">{(locale === "en" ? ["M", "W", "F"] : ["一", "三", "五"]).map(label => <span key={label}>{label}</span>)}</div>
          {half.map(d => <span key={d.date} className="activity-dot" data-level={d.level} data-active={selected !== null && value === d.i || undefined}
            onPointerEnter={() => setSelected(d.date)} onPointerDown={() => setSelected(d.date)}/>)}
        </div>
      </div>)}</div>
      <div className="activity-legend"><span>{selected !== null && description}</span>{text("少", "少", "Less")}{[0, 1, 2, 3, 4].map(level => <i key={level} data-level={level}/>)}{text("多", "多", "More")}</div>
    </div>
  </div>;
}
