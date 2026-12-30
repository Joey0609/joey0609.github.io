import { useCallback, useEffect, useRef, useState } from "react";
import { profileConfig } from "../../config";
import { useI18n } from "../../i18n/LocaleProvider";
import type { PostSummary, ProjectSummary } from "../../lib/content-types";
import { Icon } from "../../ui/Icon";
import { Link, postTransitionName } from "../../ui/Link";
import { Clock, Calendar, useLocalTime } from "./Clock";
import { Activity } from "./Activity";
import { Featured, Showcase } from "./Featured";
import { MusicPlayer } from "./MusicPlayer";
import { OrbitIcon, Underline } from "./OrbitIcon";
import { useOrbitMotion } from "./MotionPreference";
import { startFlight } from "./pilotFlight";

function Pilot() {
  const { text } = useI18n();
  const { reduced } = useOrbitMotion();
  const airspace = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const ship = useRef<HTMLSpanElement>(null);
  const jet = useRef<HTMLSpanElement>(null);
  const flight = useRef<ReturnType<typeof startFlight> | null>(null);
  const input = useRef<string | number | null>(null);
  const [stage, setStage] = useState<"idle" | "pressed" | "coasting">("idle");

  const cancel = useCallback(() => {
    input.current = null;
    flight.current?.stop();
    flight.current = null;
    setStage("idle");
  }, []);

  useEffect(() => {
    const events = new AbortController();
    const { signal } = events;
    window.addEventListener("pointerdown", e => { if (!e.isPrimary && input.current !== null) cancel(); }, { capture: true, signal });
    window.addEventListener("blur", cancel, { signal });
    window.addEventListener("pagehide", cancel, { signal });
    window.addEventListener("resize", cancel, { signal });
    window.addEventListener("keydown", e => { if (e.key === "Escape") cancel(); }, { signal });
    document.addEventListener("visibilitychange", () => { if (document.hidden) cancel(); }, { signal });
    return () => {
      events.abort();
      flight.current?.stop();
    };
  }, [cancel]);

  useEffect(() => { if (reduced) cancel(); }, [reduced, cancel]);

  useEffect(() => {
    const target = airspace.current;
    if (!target) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) cancel();
    });
    observer.observe(target);
    return () => observer.disconnect();
  }, [cancel]);

  function ignite(key: string | number) {
    if (input.current !== null) return;
    input.current = key;
    setStage("pressed");
    if (reduced) return;
    if (flight.current) flight.current.reignite();
    else if (canvas.current && ship.current && jet.current) {
      flight.current = startFlight(canvas.current, ship.current, jet.current, cancel);
    }
  }

  function release(key: string | number) {
    if (input.current !== key) return;
    input.current = null;
    flight.current?.release();
    setStage(flight.current ? "coasting" : "idle");
  }

  return <div ref={airspace} className="orbit-airspace" data-flying={(!reduced && stage !== "idle") || undefined}>
    <svg className="pilot-orbit" viewBox="0 0 740 490" fill="none" aria-hidden="true">
      <defs><linearGradient id="contrail" x1=".05" y1=".85" x2="1" y2=".45"><stop stopColor="white" stopOpacity="0"/><stop offset=".23" stopColor="white" stopOpacity=".96"/><stop offset=".46" stopColor="white" stopOpacity=".7"/><stop offset="1" stopColor="white"/></linearGradient></defs>
      <g transform="rotate(-21 375 250)">
        <ellipse cx="375" cy="250" rx="367" ry="109" stroke="url(#contrail)" strokeWidth="2.1"/>
        <path d="M26 210C75 134 343 96 584 130M727 303C652 382 331 404 168 365" stroke="white" opacity=".81" strokeDasharray="3 10" strokeWidth="1.4"/>
        <circle cx="71" cy="189" r="5.5" fill="white"/><circle cx="668" cy="316" r="4.2" fill="white"/>
      </g>
      <path d="M-15 438C52 433 155 405 252 346M51 449C139 424 213 385 251 355" stroke="url(#contrail)" strokeWidth="2.1"/>
      <g fill="white"><circle cx="146" cy="135" r="3.5"/><circle cx="68" cy="304" r="3.25"/><circle cx="627" cy="227" r="3"/><circle cx="509" cy="59" r="3"/><circle cx="258" cy="455" r="2.5"/></g>
    </svg>
    <img src="/orbit/ice.webp" className="pilot-ice" alt=""/><img src="/orbit/mint.webp" className="pilot-mint" alt=""/>
    <img src="/orbit/ice.webp" className="pilot-spark" alt=""/><img src="/orbit/ice.webp" className="pilot-spark pilot-spark-left" alt=""/>
    <button type="button" className="orbit-pilot" aria-label={text("火箭猫加速飞行", "火箭貓加速飛行", "Boost rocket cat")} aria-pressed={stage === "pressed"}
      onPointerDown={e => {
        if (!e.isPrimary) return;
        if (e.button !== 0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        ignite(e.pointerId);
      }}
      onPointerUp={e => release(e.pointerId)}
      onPointerCancel={e => { if (input.current === e.pointerId) cancel(); }}
      onLostPointerCapture={e => { if (input.current === e.pointerId) cancel(); }}
      onKeyDown={e => {
        if ((e.key !== " " && e.key !== "Enter") || e.ctrlKey || e.altKey || e.metaKey) return;
        e.preventDefault();
        if (!e.repeat) ignite(e.key);
      }}
      onKeyUp={e => release(e.key)} onBlur={cancel}
      onClick={e => { if (e.detail === 0) { ignite("tap"); release("tap"); } }}>
      <canvas ref={canvas} className="pilot-wake" aria-hidden="true"/>
      <span ref={ship} className="pilot-ship">
        <img src="/orbit/pilot.webp" alt="" draggable={false} width="1260" height="972"/>
        <span ref={jet} className="pilot-jet" aria-hidden="true"><span/></span>
      </span>
    </button>
  </div>;
}

function Welcome({ now }: { now?: Date }) {
  const { text } = useI18n();
  const { reduced } = useOrbitMotion();
  const hour = now?.getHours() ?? 8;
  const greeting = hour < 5 || hour >= 18 ? "Good Evening" : hour < 12 ? "Good Morning" : "Good Afternoon";
  return <section className="orbit-welcome" aria-label={profileConfig.name}>
    <Link className="welcome-link" to="/about/">
      <span className="welcome-salute"><span className="orbit-portrait"><img src={profileConfig.avatar} alt="" width="60" height="60"/></span>{greeting}
        <svg viewBox="0 0 32 32" aria-hidden="true" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round"><path d="M4 15 7 4m6 14L25 9m-8 17 11-2"/></svg>
      </span>
      <h1 className="welcome-name">Hi, I’m <strong>Joey.<Underline/></strong></h1>
    </Link>
      <p>{text("我做嵌入式硬件，研究行人定位，", "我做嵌入式硬體，研究行人定位，", "I build embedded systems and study pedestrian positioning. ")}<br/>{text("也给火箭发射直播写了个控制台。", "也給火箭發射直播寫了個控制台。", "I also built a dashboard for live rocket launches.")}</p>
    <div className="welcome-actions">
      <a className="welcome-button" href="#works" onClick={event => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        const works = document.getElementById("works");
        if (!works) return;
        event.preventDefault();
        works.focus({ preventScroll: true });
        works.scrollIntoView({ behavior: reduced ? "instant" : "smooth" });
      }}>{text("查看项目", "查看專案", "Projects")}<OrbitIcon name="down" size="1.24em"/></a>
      {profileConfig.links.slice().reverse().map(link => <a className="orbit-glass" key={link.url} aria-label={link.name} href={link.url} target={link.url.startsWith("mailto:") ? undefined : "_blank"} rel="noreferrer">
        {link.name === "Email" ? <OrbitIcon name="mail" size="1em"/> : <Icon name={link.icon}/>}
      </a>)}
      <a className="orbit-glass" href="/rss.xml" aria-label="RSS" target="_blank" rel="noreferrer"><OrbitIcon name="rss" size=".93em"/></a>
    </div>
  </section>;
}

export function OrbitHome({ projects, latest }: { projects: ProjectSummary[]; latest?: PostSummary }) {
  const { text } = useI18n();
  const now = useLocalTime();
  return <div className="orbit-home" id="home-content" tabIndex={-1}>
    <div className="orbit-board">
      <Welcome now={now}/><Pilot/><Clock now={now}/>
      <Featured projects={projects}/>
      {latest && <Link data-latest-post={latest.slug} className="orbit-latest orbit-glass" to={latest.url} title={latest.title}>
        <span><span className="latest-kicker"><OrbitIcon name="pen" size="1.25em"/>{text("最新文章", "最新文章", "Latest post")}</span>
          <strong style={{ viewTransitionName: postTransitionName(latest.slug) }}>{latest.title}</strong>
          <time dateTime={latest.published}>{latest.published.slice(0, 10).replaceAll("-", ".")}</time></span>
        {latest.cover && <img src={latest.cover.src} alt="" loading="lazy"/>}
      </Link>}
      <MusicPlayer/>
      <Calendar now={now}/>
      <Activity/>
    </div>
    <Showcase projects={projects}/>
  </div>;
}
