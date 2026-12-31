import { memo, useEffect, useMemo, useState } from "react";
import { useI18n } from "../../i18n/LocaleProvider";
import { Icon } from "../../ui/Icon";
import { LaunchMonth } from "./LaunchMonth";
import { OrbitIcon } from "./OrbitIcon";
import {
  currentLaunch, isLaunchFeed, isLaunchHistory, launchDays, launchFeedPath, launchTimer, localDay, refreshInterval,
  type Launch, type LaunchFeed,
} from "./launchData";
import "./launch.css";

const Month = memo(LaunchMonth);
const pad = (n: number) => String(n).padStart(2, "0");

// Visitors only request the site's snapshot. The shared LL2 quota is used at build time.
function useFeed<T extends LaunchFeed>(file: string, valid: (value: unknown) => value is T, enabled = true) {
  const [feed, setFeed] = useState<T>();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    let timer: number;
    let request: AbortController | undefined;
    async function refresh() {
      window.clearTimeout(timer);
      request?.abort();
      request = undefined;
      if (document.hidden) return;
      const controller = request = new AbortController();
      const { signal } = controller;
      const timeout = window.setTimeout(() => controller.abort(), 15_000);
      let delay = 10 * 60_000;
      try {
        const response = await fetch(launchFeedPath + file, { cache: "no-cache", signal });
        if (!response.ok) return;
        const next: unknown = await response.json();
        if (signal.aborted || !valid(next)) return;
        setFeed(last => last && last.updatedAt >= next.updatedAt ? last : next);
        delay = Math.min(refreshInterval, Math.max(delay, next.updatedAt + refreshInterval - Date.now()));
      } catch { /* Keep the last valid schedule, or the regular calendar if offline. */ }
      finally {
        window.clearTimeout(timeout);
        if (request === controller) {
          setReady(true);
          timer = window.setTimeout(refresh, delay);
        }
      }
    }
    void refresh();
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("online", refresh);
    return () => {
      window.clearTimeout(timer);
      request?.abort();
      request = undefined;
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("online", refresh);
    };
  }, [file, valid, enabled]);
  return { feed, ready };
}

// Use the wall clock instead of decrementing a counter. Sleeping tabs resume at the right flight.
function useSeconds() {
  const [time, setTime] = useState(0);
  useEffect(() => {
    let timer: number;
    function tick() {
      window.clearTimeout(timer);
      if (document.hidden) return;
      const now = Date.now();
      setTime(now);
      timer = window.setTimeout(tick, 1000 - now % 1000);
    }
    tick();
    document.addEventListener("visibilitychange", tick);
    return () => { window.clearTimeout(timer); document.removeEventListener("visibilitychange", tick); };
  }, []);
  return time;
}

function Mission({ flight, time, updatedAt, inactive }: { flight: Launch; time: number; updatedAt: number; inactive: boolean }) {
  const { text, locale } = useI18n();
  const { net, rocket, mission, location, status, image } = flight;
  const [missing, setMissing] = useState<Launch["image"]>();
  const past = time >= net;
  const heading = time - updatedAt > 3 * refreshInterval ? text("旧排期", "舊排程", "Stale schedule")
    : past ? text("最近发射", "最近發射", "Recent launch") : text("下一次发射", "下一次發射", "Next launch");
  const date = useMemo(() => new Date(net), [net]);
  const localTime = `${pad(date.getMonth() + 1)}/${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
  const credit = image?.credit && image.credit !== "Unknown" ? image.credit : "The Space Devs";
  const fullDate = useMemo(() => date.toLocaleString(locale.replace("_", "-"), { timeZoneName: "short" }), [date, locale]);
  const photo = image !== missing ? image?.file : undefined;
  return <section className="launch-mission" aria-label={heading} inert={inactive}>
    {photo && <img key={photo} className="launch-photo" src={launchFeedPath + photo} alt="" onError={() => setMissing(image)}/>}
    <div className="launch-heading" title={`The Space Devs · ${status}`}>
      <OrbitIcon name="rocket" size="1.17em"/>{heading}<small lang="en">{status}</small>
    </div>
    <div className="launch-details" lang="en" title={[rocket, mission, location, fullDate].filter(Boolean).join(" · ")}>
      <strong>{rocket}</strong>
      {mission && <span className="launch-name">{mission}</span>}
      <div className="launch-site">
        {location && <span>{location}</span>}
        <time dateTime={date.toISOString()}>{flight.precision === "HR" && "≈ "}{localTime}</time>
      </div>
    </div>
    <div role="timer" className="launch-timer" aria-live="off" title={`NET · ${fullDate}`}>{launchTimer(net, time)}</div>
    {image && photo && <a className="launch-credit" href={image.licenseUrl || image.source} target="_blank" rel="noreferrer"
      title={`${credit} · ${image.license} · The Space Devs`}>{credit}</a>}
  </section>;
}

export function LaunchCalendar({ now }: { now?: Date }) {
  const { text } = useI18n();
  const { feed, ready } = useFeed("upcoming.json", isLaunchFeed);
  const time = useSeconds();
  const flight = time && feed ? currentLaunch(feed.launches, time) : undefined;
  const [month, setMonth] = useState<boolean>();
  const showing = !!flight && !month;
  // Defer the larger archive until the month is needed, then reuse it across flips.
  const needsHistory = month !== undefined || (ready && !!time && !flight);
  const { feed: history } = useFeed("history.json", isLaunchHistory, needsHistory);
  const today = now ? localDay(now) : 0;
  const days = useMemo(() => launchDays(history, feed, today, flight?.id), [history, feed, today, flight?.id]);
  const label = showing ? text("查看月历", "查看月曆", "Show calendar") : text("查看发射任务", "查看發射任務", "Show launch");
  return <div className="launch-calendar" data-mission={showing || undefined} data-flip={month !== undefined || undefined}>
    <Month now={now} current={flight} days={days} inactive={showing}/>
    {flight && feed && <>
      <Mission flight={flight} time={time} updatedAt={feed.updatedAt} inactive={!showing}/>
      <button type="button" className="launch-switch" aria-label={label} title={label} onClick={() => setMonth(showing)}>
        {showing ? <Icon name="calendar"/> : <OrbitIcon name="rocket"/>}
      </button>
    </>}
  </div>;
}
