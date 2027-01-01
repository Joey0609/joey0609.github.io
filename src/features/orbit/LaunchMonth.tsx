import { useEffect, useMemo, useRef, useState } from "react";
import { useI18n } from "../../i18n/LocaleProvider";
import { Icon } from "../../ui/Icon";
import { dateOnly, firstLaunchYear, hasLaunched, launchDay, launchFeedPath, type Launch, type LaunchImage } from "./launchData";

const pad = (n: number) => String(n).padStart(2, "0");
const firstMonth = firstLaunchYear * 12;

function launchTime(launch: Launch) {
  if (dateOnly(launch)) return launch.precision === "DAY" ? "" : launch.precision;
  const date = new Date(launch.net);
  const hm = `${pad(date.getHours())}:${pad(date.getMinutes())}`;
  if (launch.precision === "HR") return `≈ ${hm}`;
  return launch.precision === "SEC" || (launch.precision === null && date.getSeconds()) ? `${hm}:${pad(date.getSeconds())}` : hm;
}

function LaunchThumbnail({ image, rocket }: { image: LaunchImage; rocket: string }) {
  const [missing, setMissing] = useState(false);
  if (!image.file || missing) return null;
  const credit = image.credit && image.credit !== "Unknown" ? image.credit : "The Space Devs";
  return <a className="launch-day-photo" href={image.licenseUrl || image.source} target="_blank" rel="noreferrer"
    title={[credit, image.license].filter(value => value && value !== "Unknown").join(" · ")}>
    <img src={launchFeedPath + image.file} alt={rocket} loading="lazy" decoding="async" onError={() => setMissing(true)}/>
    <small><span>{credit}</span></small>
  </a>;
}

function LaunchEntry({ launch }: { launch: Launch }) {
  const { image, rocket, mission, location, status, net } = launch;
  const time = launchTime(launch);
  const title = <h3>{mission || rocket}</h3>;
  return <li data-past={hasLaunched(launch) || undefined}>
    {image?.file && <LaunchThumbnail key={image.file} image={image} rocket={rocket}/>}
    <div className="launch-day-info">
      <div className="launch-day-time">
        {time ? <time dateTime={new Date(net).toISOString().slice(0, dateOnly(launch) ? 10 : undefined)}>
          <Icon name="schedule" size={17}/>{time}
        </time> : title}
        <span data-status={status}>{status}</span>
      </div>
      {time && title}
      {mission && mission !== rocket && <p><Icon name="launchVehicle" size={16}/><strong>{rocket}</strong></p>}
      {location && <p><Icon name="launchSite" size={16}/>{location}</p>}
    </div>
  </li>;
}

function LaunchDetails({ day, launches, close }: { day: number; launches: Launch[]; close: () => void }) {
  const { text, locale } = useI18n();
  const dialog = useRef<HTMLDialogElement>(null);
  const year = Math.floor(day / 10000), month = Math.floor(day / 100) % 100;
  const date = `${year}/${pad(month)}/${pad(day % 100)}`;
  const weekday = new Date(year, month - 1, day % 100).toLocaleDateString(locale.replace("_", "-"), { weekday: "short" });
  useEffect(() => { dialog.current?.showModal(); }, []);
  const dismiss = () => {
    // The native close event can arrive after the next date has been selected.
    dialog.current?.close();
    close();
  };
  return <dialog ref={dialog} className="launch-day-dialog" aria-label={date} onCancel={dismiss}
    onClick={e => { if (e.target === e.currentTarget) dismiss(); }}>
    <div>
      <header>
        <Icon name="calendar"/><h2>{date}</h2><span>{weekday}</span>
        <button type="button" aria-label={text("关闭", "關閉", "Close")} onClick={dismiss}><Icon name="close"/></button>
      </header>
      <ol lang="en" tabIndex={0}>
        {launches.map(launch => <LaunchEntry key={launch.id} launch={launch}/>)}
      </ol>
    </div>
  </dialog>;
}

type MonthProps = { now?: Date; current?: Launch; days: Map<number, Launch[]>; inactive: boolean };

export function LaunchMonth({ now, current, days, inactive }: MonthProps) {
  const { text, locale } = useI18n();
  const [browsing, setBrowsing] = useState<number>();
  const [selected, setSelected] = useState<number>();
  const present = now ? now.getFullYear() * 12 + now.getMonth() : firstMonth;
  const month = Math.max(firstMonth, browsing ?? present);
  const year = Math.floor(month / 12);
  const lastYear = useMemo(() => {
    let latest = firstLaunchYear;
    for (const key of days.keys()) latest = Math.max(latest, Math.floor(key / 10000));
    return Math.max(latest, year, Math.floor(present / 12) + 1);
  }, [days, year, present]);
  const changeMonth = (by: number) => setBrowsing(value => Math.max(firstMonth, (value ?? present) + by));
  const weekdays = locale === "en" ? ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"] : ["一", "二", "三", "四", "五", "六", "日"];
  const skip = (new Date(year, month % 12, 1).getDay() + 6) % 7;
  const count = now ? new Date(year, month % 12 + 1, 0).getDate() : 0;
  const today = now && month === present ? now.getDate() : 0;
  const label = `${year}/${pad(month % 12 + 1)}`;
  const marked = current && launchDay(current);
  const picked = selected === undefined ? undefined : days.get(selected);
  const yearLabel = text("选择年份", "選擇年份", "Select year");
  return <section className="orbit-calendar orbit-glass" inert={inactive} aria-label={text("日历", "日曆", "Calendar")}>
    <div className="calendar-heading">
      <button type="button" aria-label={text("回到今天", "回到今天", "Today")} onClick={() => setBrowsing(undefined)}>
        <span aria-live="polite">{now && `${label}${today ? `/${pad(today)}` : ""}`}</span>
        {today > 0 && now && <span>{now.toLocaleDateString(locale.replace("_", "-"), { weekday: "short" })}</span>}
      </button>
      <label className="calendar-year" title={yearLabel}>
        <Icon name="calendarEdit" size={18}/>
        <select aria-label={yearLabel} value={year} onChange={e => setBrowsing(Math.max(firstMonth, Number(e.target.value) * 12 + month % 12))}>
          {Array.from({ length: lastYear - firstLaunchYear + 1 }, (_, i) => <option key={i}>{firstLaunchYear + i}</option>)}
        </select>
      </label>
      <button type="button" onClick={() => changeMonth(-1)} disabled={!now || month === firstMonth} aria-label={text("上个月", "上個月", "Previous month")}><Icon name="chevronLeft"/></button>
      <button type="button" onClick={() => changeMonth(1)} disabled={!now} aria-label={text("下个月", "下個月", "Next month")}><Icon name="chevronRight"/></button>
    </div>
    <div className="calendar-days" key={month} style={{ gridTemplateRows: `repeat(${1 + Math.ceil((count + skip) / 7)}, minmax(0, 1fr))` }}>
      {weekdays.map((d, i) => <b key={d} data-current={today > 0 && i === (now!.getDay() + 6) % 7 || undefined}>{d}</b>)}
      {Array.from({ length: count }, (_, i) => {
        const day = i + 1;
        const key = year * 10000 + (month % 12 + 1) * 100 + day;
        const style = !i ? { gridColumnStart: skip + 1 } : undefined;
        const launches = days.get(key);
        if (!launches) return <span key={day} style={style} aria-current={day === today ? "date" : undefined}>{day}</span>;
        const past = launches.filter(hasLaunched).length;
        const kind = !past ? "upcoming" : past === launches.length ? "history" : "both";
        const title = launches.map(l => [launchTime(l), l.rocket, l.mission, l.status].filter(Boolean).join(" · ")).join("\n");
        return <button key={day} type="button" style={style} data-launch-day={kind} data-active={key === marked || undefined}
          aria-label={`${label}/${pad(day)} · ${title}`} aria-haspopup="dialog" title={title} onClick={() => setSelected(key)}>
          <span aria-current={day === today ? "date" : undefined}>{day}</span>
        </button>;
      })}
    </div>
    {selected && picked && !inactive && <LaunchDetails launches={picked} day={selected} close={() => setSelected(undefined)}/>}
  </section>;
}
