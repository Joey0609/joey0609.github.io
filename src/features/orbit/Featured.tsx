import { useEffect, useRef, useState } from "react";
import { useI18n } from "../../i18n/LocaleProvider";
import type { ProjectSummary } from "../../lib/content-types";
import { Link } from "../../ui/Link";
import { useOrbitMotion } from "./MotionPreference";
import { OrbitIcon, Underline } from "./OrbitIcon";
import { Stars } from "./Stars";

type Props = { projects: ProjectSummary[] };
const name = (project: ProjectSummary) => project.featured?.title || project.title;

export function Featured({ projects }: Props) {
  const { text } = useI18n();
  const { reduced } = useOrbitMotion();
  const [index, setIndex] = useState(0);
  const [hover, setHover] = useState(false);
  const [focused, setFocused] = useState(false);
  const [visible, setVisible] = useState(false);
  const ref = useRef<HTMLElement>(null);
  const count = projects.length;
  const current = projects[index % count];
  useEffect(() => {
    if (!ref.current || count < 2) return;
    let inView = false;
    const update = () => setVisible(inView && !document.hidden);
    const observer = new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; update(); }, { threshold: .25 });
    observer.observe(ref.current);
    document.addEventListener("visibilitychange", update);
    return () => { observer.disconnect(); document.removeEventListener("visibilitychange", update); };
  }, [count]);
  const playing = !reduced && visible && !hover && !focused;
  useEffect(() => {
    if (!playing || count < 2) return;
    const timer = setTimeout(() => setIndex((index + 1) % count), 5100);
    return () => clearTimeout(timer);
  }, [playing, index, count]);
  if (!current) return null;
  const label = text("精选项目", "精選專案", "Featured projects");
  return <section className="orbit-feature" ref={ref} aria-label={label}
    onPointerEnter={e => { if (e.pointerType === "mouse") setHover(true); }} onPointerLeave={() => setHover(false)}
    onFocus={e => setFocused(e.target.matches(":focus-visible"))} onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setFocused(false); }}
    onKeyDown={e => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      e.preventDefault();
      setIndex((index + (e.key === "ArrowLeft" ? -1 : 1) + count) % count);
    }}>
    {projects.map(project => {
      const image = project.featured?.artwork || project.cover?.src;
      return <span aria-hidden="true" key={project.slug} className="orbit-poster" data-art={project.featured?.icon} data-active={project === current || undefined}>
        {image && <img alt="" src={image} loading="lazy"/>}
      </span>;
    })}
    <div className="feature-top"><OrbitIcon name={current.featured?.icon ?? "tiles"} size="1.25em"/>{label}<Stars project={current}/></div>
    <Link id="orbit-pick" to={current.url} aria-live={playing ? "off" : "polite"}>
      <span key={current.slug}><strong><span>{name(current)}</span><OrbitIcon name="go" size=".75em"/></strong>
        <span>{current.featured?.brief || current.description || current.excerpt}</span></span>
    </Link>
    {count > 1 && <div className="feature-pages">
      {projects.map((project, n) => <button type="button" key={project.slug} aria-controls="orbit-pick"
        aria-pressed={project === current} aria-label={`${n + 1} / ${count} · ${name(project)}`} onClick={() => setIndex(n)}><span/></button>)}
    </div>}
  </section>;
}

export function Showcase({ projects }: Props) {
  const { text } = useI18n();
  return <section className="orbit-showcase" id="works" aria-labelledby="works-title" tabIndex={-1}>
    <div className="works-bar">
      <h2 id="works-title">{text("我的项目", "我的專案", "My projects")}<Underline/></h2>
      <Link to="/project/" className="orbit-glass">{text("全部项目", "全部專案", "All projects")}<OrbitIcon name="right"/></Link>
    </div>
    {projects.length > 0 && <div className="works-grid">{projects.map(project => <Link key={project.slug} className="work-tile orbit-glass" data-featured-project={project.slug} to={project.url}>
      <div className="work-art">{project.cover ? <img src={project.cover.src} alt="" loading="lazy"/> : <OrbitIcon name={project.featured?.icon ?? "tiles"} size="40%"/>}<Stars project={project}/></div>
      <div className="work-copy"><div><h3>{name(project)}</h3><p>{project.featured?.label || project.description || project.excerpt}</p></div><span><OrbitIcon name="go" size="1.35em"/></span></div>
    </Link>)}</div>}
  </section>;
}
