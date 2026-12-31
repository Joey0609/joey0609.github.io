import { useEffect, useState } from "react";
import { useI18n } from "../../i18n/LocaleProvider";
import { Icon } from "../../ui/Icon";

export function useLocalTime() {
  const [now, setNow] = useState<Date>();
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    function update() {
      clearTimeout(timer);
      if (document.hidden) return;
      setNow(new Date());
      timer = setTimeout(update, 60000 - Date.now() % 60000);
    }
    update();
    document.addEventListener("visibilitychange", update);
    return () => { clearTimeout(timer); document.removeEventListener("visibilitychange", update); };
  }, []);
  return now;
}

const pad = (n: number) => String(n).padStart(2, "0");
const segments = ["abcdef", "bc", "abdeg", "abcdg", "bcfg", "acdfg", "acdefg", "abc", "abcdefg", "abcdfg"];
const paths = { a: "M2 1h8", b: "M11 2v8", c: "M11 12v8", d: "M2 21h8", e: "M1 12v8", f: "M1 2v8", g: "M2 11h8" };

export function Clock({ now }: { now?: Date }) {
  const { text } = useI18n();
  const [twelve, setTwelve] = useState(false);
  useEffect(() => { try { setTwelve(localStorage.getItem("orbit-clock") === "12"); } catch { /* optional */ } }, []);
  const hour = now?.getHours() ?? 12;
  const night = hour >= 18 || hour < 6;
  const time = now ? pad(twelve ? hour % 12 || 12 : hour) + pad(now.getMinutes()) : "----";
  const suffix = twelve ? (hour < 12 ? "AM" : "PM") : "";
  return <button type="button" className="orbit-clock orbit-glass" aria-pressed={twelve}
    aria-label={`${time.slice(0, 2)}:${time.slice(2)} ${suffix} · ${text("12 小时制", "12 小時制", "12-hour clock")}`}
    onClick={() => {
      setTwelve(!twelve);
      try { localStorage.setItem("orbit-clock", twelve ? "24" : "12"); } catch { /* optional */ }
    }}>
    <svg aria-hidden="true" viewBox="0 0 48 45" className="clock-sky">
      <defs><linearGradient id="cloud-tint" x2=".3" y2="1"><stop stopColor="white"/><stop offset="1" stopColor="#cce6ff"/></linearGradient></defs>
      {night ? <><path fill="#6963e9" d="M21 3A14 14 0 1 0 35 21Q17 25 21 3Z"/><path fill="white" d="M32 1q.5 7 7 8-6.5.7-7 8-.6-7.3-7-8 6-.7 7-8"/></> : <g fill="#ffcc46" stroke="#ffcf5e" strokeWidth="2.7" strokeLinecap="round"><circle cx="18" cy="18" r="9"/><path d="M18 2v3M2 18h3M7 7l2 2M29 7l-2 2M7 29l2-2M31 18h3"/></g>}
      <path d="M17 39a8 8 0 0 1 0-16 12 12 0 0 1 23 3 6.5 6.5 0 0 1 0 13Z" fill="url(#cloud-tint)" stroke="white" strokeWidth="1.3"/>
    </svg>
    <svg className="orbit-lcd" viewBox="0 0 66 22" stroke="currentColor" strokeWidth="1.3" fill="none" aria-hidden="true">
      {Array.from(time, (digit, i) => <g key={i} transform={`translate(${[0, 15, 39, 54][i]})`}>{Object.entries(paths).map(([seg, d]) => <path key={seg} d={d} opacity={(segments[Number(digit)] ?? "g").includes(seg) ? 1 : .07}/>)}</g>)}
      <path d="M33 6v2.5m0 5.5v2.5"/>
    </svg>
    {suffix && <small>{suffix}</small>}
  </button>;
}

export function Calendar({ now, launchTime, inactive }: { now?: Date; launchTime?: number; inactive: boolean }) {
  const { text, locale } = useI18n();
  const [offset, setOffset] = useState(0);
  const date = now && new Date(now.getFullYear(), now.getMonth() + offset, 1);
  const weekdays = locale === "en" ? ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"] : ["一", "二", "三", "四", "五", "六", "日"];
  const skip = date ? (date.getDay() + 6) % 7 : 0;
  const days = date ? new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate() : 0;
  const today = now && offset === 0 ? now.getDate() : 0;
  const launch = launchTime && new Date(launchTime);
  const marked = launch && date && launch.getFullYear() === date.getFullYear() && launch.getMonth() === date.getMonth() ? launch.getDate() : 0;
  return <section className="orbit-calendar orbit-glass" inert={inactive} aria-label={text("日历", "日曆", "Calendar")}>
    <div className="calendar-heading">
      <button type="button" aria-label={text("回到今天", "回到今天", "Today")} onClick={() => setOffset(0)}>
        <span aria-live="polite">{date && `${date.getFullYear()}/${pad(date.getMonth() + 1)}${today ? `/${pad(today)}` : ""}`}</span>
        {today > 0 && now && <span>{now.toLocaleDateString(locale.replace("_", "-"), { weekday: "short" })}</span>}
      </button>
      <button type="button" onClick={() => setOffset(offset - 1)} aria-label={text("上个月", "上個月", "Previous month")}><Icon name="chevronLeft"/></button>
      <button type="button" onClick={() => setOffset(offset + 1)} aria-label={text("下个月", "下個月", "Next month")}><Icon name="chevronRight"/></button>
    </div>
    <div className="calendar-days" key={offset} style={{ gridTemplateRows: `repeat(${1 + Math.ceil((days + skip) / 7)}, 1fr)` }}>
      {weekdays.map((d, i) => <b key={d} data-current={today > 0 && i === (now!.getDay() + 6) % 7 || undefined}>{d}</b>)}
      {Array.from({ length: days }, (_, i) => <span key={i} style={!i ? { gridColumnStart: skip + 1 } : undefined}
        data-launch-day={marked === i + 1 || undefined} title={marked === i + 1 ? text("发射日", "發射日", "Launch day") : undefined}
        aria-current={today === i + 1 ? "date" : undefined}>{i + 1}</span>)}
    </div>
  </section>;
}
