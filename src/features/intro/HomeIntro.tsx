import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useI18n } from "../../i18n/LocaleProvider";
import { StudioForeground } from "./layers/StudioForeground";
import { createFlightRenderer } from "./flight/renderFlight.js";
import { styleRocket } from "./flight/styleRocket";
import { chapters, clamp, ease, mix, sampleScene } from "./timeline";
import { projectPlane, sceneLayout } from "./sceneLayout";
import "./intro.css";

type FlightRenderer = { refs: Record<string, any>; render: (p: number, time?: number, still?: boolean) => void };
const starSeeds = Array.from({ length: 125 }, (_, i) => ({ x: (i * 977 + 83) % 1600, y: (i * 463 + 37) % 900, r: i % 13 === 0 ? 1.8 : .5 + (i % 5) * .18 }));
const reducedQuery = "(prefers-reduced-motion: reduce)";
const subscribeReduced = (notify: () => void) => { const media = matchMedia(reducedQuery); media.addEventListener("change", notify); return () => media.removeEventListener("change", notify); };

export function HomeIntro() {
  const { text, locale } = useI18n();
  const reduced = useSyncExternalStore(subscribeReduced, () => matchMedia(reducedQuery).matches, () => false);
  const trackRef = useRef<HTMLElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const worldRef = useRef<SVGGElement>(null);
  const studioRef = useRef<HTMLDivElement>(null);
  const rocketRef = useRef<SVGGElement>(null);
  const modelRef = useRef<SVGGElement>(null);
  const earthRef = useRef<HTMLDivElement>(null);
  const landscapeRef = useRef<HTMLDivElement>(null);
  const skyRef = useRef<HTMLDivElement>(null);
  const endingRef = useRef<HTMLDivElement>(null);
  const [chapter, setChapter] = useState(0);
  const [modelFailed, setModelFailed] = useState(false);
  const [ready, setReady] = useState(0);
  const [flightAssets, setFlightAssets] = useState(false);
  const rendererRef = useRef<FlightRenderer | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    let disposed = false;
    fetch("/rockets/falcon-9.svg", { signal: controller.signal }).then(r => { if (!r.ok) throw new Error("Rocket model"); return r.text(); }).then(source => {
      if (disposed || !modelRef.current) return;
      const parsed = new DOMParser().parseFromString(source, "image/svg+xml");
      if (parsed.querySelector("parsererror")) throw new Error("Invalid rocket SVG");
      const svg = document.importNode(parsed.documentElement, true);
      // 内联可信本地模型，保留原节点和所有渐变引用。
      modelRef.current.replaceChildren(...Array.from(svg.childNodes));
      styleRocket(modelRef.current);
      const renderer: FlightRenderer = createFlightRenderer(modelRef.current);
      renderer.refs.satellites.forEach((satellite: SVGGElement) => {
        const body = document.createElementNS("http://www.w3.org/2000/svg", "g");
        body.setAttribute("data-satellite-body", "");
        body.append(...Array.from(satellite.childNodes));
        const star = document.createElementNS("http://www.w3.org/2000/svg", "path");
        star.setAttribute("d", "M19-5 20-1 24 0 20 1 19 5 18 1 14 0 18-1Z");
        star.setAttribute("fill", "#e3efff"); star.setAttribute("opacity", "0");
        star.setAttribute("data-satellite-star", "");
        satellite.append(body, star);
      });
      rendererRef.current = renderer;
      renderer.render(0, 0, true);
      setReady(version => version + 1);
    }).catch(error => { if (!disposed && error.name !== "AbortError") setModelFailed(true); });
    return () => { disposed = true; controller.abort(); rendererRef.current = null; };
  }, []);

  useEffect(() => {
    const track = trackRef.current, viewport = viewportRef.current, world = worldRef.current;
    if (!track || !viewport || !world) return;
    let frame = 0, top = 0, range = 1, currentChapter = -1, visible = true;
    let mobile = viewport.clientWidth / viewport.clientHeight < 1.15;
    let screenScale = 1, aspect = 1600 / 900, lastProgress: number | null = null;
    const seatedAvatar = studioRef.current?.querySelector<HTMLElement>("[data-avatar=seated]") ?? null;
    const standingAvatar = studioRef.current?.querySelector<HTMLElement>("[data-avatar=standing]") ?? null;
    const satelliteParts = (rendererRef.current?.refs.satellites ?? []).map((node: SVGGElement) => ({ node, body: node.querySelector("[data-satellite-body]"), star: node.querySelector("[data-satellite-star]") }));
    const set = (node: Element | null, attr: string, value: string | number) => node?.setAttribute(attr, String(value));
    const measure = () => {
      const previousRange = range;
      // 旋转时浏览器可能先夹紧 scrollY；保留上一帧进度，不能用夹紧后的旧坐标反算。
      const previousProgress = lastProgress ?? 0;
      const inScene = previousRange > 1 && lastProgress !== null && previousProgress > 0 && previousProgress < 1 && visible;
      const header = document.querySelector(".ui-header")?.getBoundingClientRect().height ?? 72;
      track.style.setProperty("--intro-header", `${header}px`);
      top = track.getBoundingClientRect().top + scrollY - header;
      range = Math.max(1, track.offsetHeight - viewport.offsetHeight);
      mobile = viewport.clientWidth / viewport.clientHeight < 1.15;
      aspect = viewport.clientWidth / viewport.clientHeight;
      screenScale = Math.max(viewport.clientWidth / sceneLayout.width, viewport.clientHeight / sceneLayout.height);
      if (!reduced && inScene && Math.abs(previousRange - range) > 1) scrollTo({ top: top + previousProgress * range, behavior: "instant" });
      wake();
    };
    const draw = () => {
      frame = 0;
      const p = reduced ? 0 : clamp((scrollY - top) / range);
      lastProgress = p;
      const s = sampleScene(p, mobile, aspect);
      if (p > .16 && !flightAssets) setFlightAssets(true);
      track.dataset.progress = p.toFixed(4);
      viewport.style.setProperty("--intro-space", `${s.space * 100}%`);
      viewport.style.setProperty("--intro-ground", String(1 - s.space));
      viewport.style.setProperty("--intro-stars", String(ease(.56, .73, p)));
      viewport.style.setProperty("--intro-ending", String(s.ending));
      if (endingRef.current) {
        endingRef.current.inert = s.ending < .01;
        endingRef.current.setAttribute("aria-hidden", String(s.ending < .01));
      }
      viewport.style.setProperty("--intro-greeting", String(1 - ease(.08, .17, p)));
      viewport.style.setProperty("--intro-countdown", String(ease(.385, .415, p) * (1 - ease(.49, .515, p))));
      viewport.style.setProperty("--intro-progress", `${p * 100}%`);
      set(world, "transform", `translate(800 450) scale(${s.zoom}) translate(${-s.cx} ${-s.cy})`);
      // 海岸、发射台和火箭共用世界镜头，地理位置不在接近过程中切换。
      const horizon = 450 + (sceneLayout.horizon - s.cy) * s.zoom;
      const worldScale = screenScale * s.zoom;
      if (landscapeRef.current) landscapeRef.current.style.transform = projectPlane(worldScale, -s.cx, -s.cy);
      if (skyRef.current) skyRef.current.style.transform = projectPlane(screenScale, -800, horizon - 1100);
      const rocketScale = sceneLayout.rocket.scale;
      set(rocketRef.current, "transform", `translate(${s.engineX} ${s.engineY}) rotate(${s.pitch}) scale(${rocketScale}) translate(${-sceneLayout.rocket.axisX} ${-sceneLayout.rocket.engineY})`);
      const studioScale = worldScale * mix(1, .8, ease(.12, .28, p));
      if (studioRef.current) {
        studioRef.current.style.visibility = p > .5 ? "hidden" : "visible";
        studioRef.current.style.transform = projectPlane(studioScale, (sceneLayout.studio.x - s.cx) * worldScale / studioScale, (sceneLayout.studio.y - s.cy) * worldScale / studioScale);
      }
      const pose = ease(.12, .255, p);
      if (seatedAvatar) seatedAvatar.style.opacity = String(1 - pose);
      if (standingAvatar) standingAvatar.style.opacity = String(pose);
      const earthY = mix(1200, 570, ease(.625, .74, p)) + 200 * ease(.85, 1, p);
      if (earthRef.current) earthRef.current.style.transform = projectPlane(screenScale, -1100, earthY - 870);
      const count = track.querySelector<HTMLOutputElement>("[data-countdown]");
      if (count) {
        const n = Math.max(0, 3 - Math.floor(clamp((p - .415) / .065) * 4));
        const value = n > 0 ? `T−0${n}` : "T+00";
        if (count.value !== value) {
          count.value = value;
          if (!reduced) count.animate([{ transform: "scale(.94)" }, { transform: "scale(1.025)" }, { transform: "scale(1)" }], { duration: 300, easing: "cubic-bezier(.2,.8,.2,1)" });
        }
      }
      const renderer = rendererRef.current;
      if (renderer) {
        renderer.render(s.flight, p * 30000, true);
        // 抵消总成的横移、上升和俯仰，塔架与排焰平台始终固定在原海岸落点。
        set(renderer.refs.ground, "transform", `translate(${sceneLayout.rocket.axisX} ${sceneLayout.rocket.engineY}) rotate(${-s.pitch}) translate(${-s.driftX / rocketScale} ${-s.rise / rocketScale}) translate(${-sceneLayout.rocket.axisX} ${-sceneLayout.rocket.engineY})`);
        // 弃置件沿世界坐标向下离场；不能沿不断旋转的火箭局部轴退出。
        // 每帧保留共享渲染器的分离位移，再追加单调增加的离场距离，避免重设位置后飞回。
        const angle = s.pitch * Math.PI / 180;
        const withdraw = (node: Element, distance: number) => {
          set(node, "transform", `translate(${Math.sin(angle) * distance} ${Math.cos(angle) * distance}) ${node.getAttribute("transform")}`);
        };
        withdraw(renderer.refs.first, 18000 * ease(.68, .81, p));
        for (const side of ["left", "right"]) withdraw(renderer.refs[side], 16000 * ease(.735, .84, p));
        const upperDeparture = 14000 * ease(.80, .94, p);
        withdraw(renderer.refs.second, upperDeparture);
        // 载荷已自由飞行，抵消二级父组新增的世界位移，不能被带回或一起拖走。
        withdraw(renderer.refs.payload, -upperDeparture);
        satelliteParts.forEach(({ node: satellite, body, star }: {node: SVGGElement; body: Element | null; star: Element | null}, i: number) => {
          const shrink = ease(.88, .97, p), center = i - 5.5;
          const released = ease(.78, .88, p);
          const base = satellite.getAttribute("transform") || "";
          // 同一批卫星共同散开，减少竖直排队感；两维轨迹仍按进度确定性求值。
          satellite.setAttribute("transform", `${base} translate(${center * (30 * released + 70 * shrink)} ${(-center * 40 + Math.sin(i * 2.4) * 55) * released + Math.sin(i * 2.1) * 400 * shrink})`);
          set(body, "transform", `translate(19 0) scale(${1 - shrink}) translate(-19 0)`);
          set(star, "opacity", shrink);
        });
      }
      const nextChapter = chapters.reduce((result, item, index) => p >= item.at ? index : result, 0);
      if (nextChapter !== currentChapter) { currentChapter = nextChapter; setChapter(nextChapter); }
    };
    const wake = () => { if (!frame && visible && !document.hidden) frame = requestAnimationFrame(draw); };
    const observer = new ResizeObserver(measure); observer.observe(viewport);
    const intersection = new IntersectionObserver(entries => { visible = entries[0].isIntersecting; if (visible) wake(); else track.dataset.typing = "false"; }, { rootMargin: "100px" }); intersection.observe(track);
    window.addEventListener("scroll", wake, { passive: true });
    window.addEventListener("resize", measure, { passive: true });
    document.addEventListener("visibilitychange", wake);
    measure();
    return () => { cancelAnimationFrame(frame); observer.disconnect(); intersection.disconnect(); window.removeEventListener("scroll", wake); window.removeEventListener("resize", measure); document.removeEventListener("visibilitychange", wake); };
  }, [ready, reduced, flightAssets]);

  const skip = () => {
    const content = document.getElementById("home-content");
    if (content) { content.scrollIntoView({ behavior: "instant", block: "start" }); content.focus({ preventScroll: true }); }
  };
  return <section ref={trackRef} className={`intro-track${reduced ? " intro-reduced" : ""}`} aria-label={text("从代码到群星", "從程式到群星", "From code to the stars")} data-pagefind-ignore="all">
    <div className="intro-viewport" ref={viewportRef}>
      <div ref={skyRef} className="intro-plane intro-sky-plane intro-painted-sky" aria-hidden="true"><img src="/intro/sky.webp" width="1600" height="900" alt=""/></div>
      <div ref={landscapeRef} className="intro-plane intro-coast-plane" aria-hidden="true"><div className="intro-ocean"/><img className="intro-landscape-dark" src="/intro/coast-dusk.webp" width="1600" height="900" alt=""/><img className="intro-landscape-light" src="/intro/coast-dawn.webp" width="1600" height="900" alt=""/></div>
      <div ref={earthRef} className="intro-plane intro-earth-plane" aria-hidden="true">{flightAssets && <img src="/intro/earth.webp" width="2200" height="1238" alt=""/>}</div>
      <div ref={studioRef} className="intro-plane intro-studio-plane" aria-hidden="true"><StudioForeground/></div>
      <svg className="intro-art intro-star-art" data-scene-layer="stars" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <g className="intro-starfield" fill="#d9eaff">{starSeeds.map((star, i) => <circle key={i} cx={star.x} cy={star.y} r={star.r} opacity={.35 + (i % 6) * .1}/>)}</g>
      </svg>
      <svg className="intro-art intro-flight-art" data-scene-layer="vehicle" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <g ref={worldRef} transform="translate(800 450) scale(2.75) translate(-460 -500)">
          <g ref={rocketRef} transform="translate(1349.2 504.1) scale(.13)"><g visibility={ready ? "hidden" : "visible"}><path d="M150 890V130q10-40 20 0v760Z" fill="#edf2f6"/><path d="M150 410h20v60h-20Z" fill="#1b2634"/><path d="M140 899h40v20h-40Z" fill="#8893a3"/></g><g ref={modelRef}/></g>
        </g>
      </svg>
      <div className="intro-vignette" aria-hidden="true"/>
      <div className="intro-greeting"><p>Joey0609</p><h1>{text("脚踏实地，仰望星空。", "腳踏實地，仰望星空。", "Feet on the ground.\nEyes on the stars.")}</h1></div>
      <output className="intro-countdown" data-countdown="" aria-label={text("发射倒计时", "發射倒數", "Launch countdown")}>T−03</output>
      <div ref={endingRef} className="intro-ending" inert aria-hidden="true"><p>Per aspera ad astra</p><h2>{text("寻此苦旅，终抵群星。", "尋此苦旅，終抵群星。", "Through hardship, to the stars.")}</h2><button type="button" onClick={skip}>{text("探索我的世界", "探索我的世界", "Explore my world")} <span aria-hidden="true">↓</span></button></div>
      <div className="intro-bottom"><p className="intro-chapter">{locale === "en" ? chapters[chapter].en : locale === "zh_TW" ? chapters[chapter].tw : chapters[chapter].cn}</p><button type="button" className="intro-skip" onClick={skip}>{reduced ? text("探索项目", "探索專案", "Explore projects") : text("跳过开场", "略過開場", "Skip intro")} <span aria-hidden="true">↘</span></button></div>
      <div className="intro-scroll-hint" aria-hidden="true"><span/><p>{text("向下滚动，向上探索", "向下捲動，向上探索", "Scroll down. Look up.")}</p></div>
      <div className="intro-progress" aria-hidden="true"/>
      {modelFailed && <p className="intro-model-error">{text("飞行场景暂未加载，仍可继续浏览项目。", "飛行場景暫未載入，仍可繼續瀏覽專案。", "The flight scene is unavailable. You can still explore the projects.")}</p>}
      <noscript><p className="intro-noscript">{text("启用 JavaScript 可体验连续运镜。", "啟用 JavaScript 可體驗連續運鏡。", "Enable JavaScript to experience the journey.")} <a href="#home-content">{text("查看项目与文章", "查看專案與文章", "View projects and posts")}</a></p></noscript>
    </div>
  </section>;
}
