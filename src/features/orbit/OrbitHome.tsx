import { profileConfig } from "../../config";
import { useI18n } from "../../i18n/LocaleProvider";
import type { PostSummary, ProjectSummary } from "../../lib/content-types";
import { Icon } from "../../ui/Icon";
import { Link, postTransitionName } from "../../ui/Link";
import { Clock, useLocalTime } from "./Clock";
import { LaunchCalendar } from "./LaunchCalendar";
import { Activity } from "./Activity";
import { Featured, Showcase } from "./Featured";
import { MusicPlayer } from "./MusicPlayer";
import { OrbitIcon, Underline } from "./OrbitIcon";
import { useOrbitMotion } from "./MotionPreference";
import { Pilot } from "./Pilot";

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
      <LaunchCalendar now={now}/>
      <Activity/>
    </div>
    <Showcase projects={projects}/>
  </div>;
}
