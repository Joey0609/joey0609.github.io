import { useCallback, useEffect, useRef, useState } from "react";
import { useI18n } from "../../i18n/LocaleProvider";
import { useOrbitMotion } from "./MotionPreference";
import { OrbitIcon } from "./OrbitIcon";
import { startFlight, startLaunch } from "./pilotFlight";
import "./pilot.css";

function Exhaust() {
  return <svg className="pilot-exhaust" viewBox="0 0 1260 972" aria-hidden="true" fill="none">
    <defs>
      <linearGradient id="pilot-tail"><stop stopColor="#2692ff" stopOpacity="0"/><stop offset=".38" stopColor="#21aaff" stopOpacity=".68"/><stop offset=".74" stopColor="#50f9ff"/><stop offset="1" stopColor="#b8fff3"/></linearGradient>
      <linearGradient id="pilot-hot"><stop stopColor="#ccffff" stopOpacity="0"/><stop offset=".69" stopColor="#eaffff" stopOpacity=".86"/><stop offset="1" stopColor="#fff"/></linearGradient>
      <filter id="pilot-mist" x="-30%" y="-80%" width="160%" height="260%"><feGaussianBlur stdDeviation="32"/></filter>
      <filter id="pilot-glow" x="-30%" y="-60%" width="160%" height="220%"><feGaussianBlur stdDeviation="7"/></filter>
      <path id="pilot-flare" d="M273 708C95 766-190 906-768 945C-371 946 42 969 329 818Z" fill="url(#pilot-tail)"/>
    </defs>
    <use href="#pilot-flare" stroke="url(#pilot-tail)" strokeWidth="104" filter="url(#pilot-mist)"/>
    <use href="#pilot-flare" filter="url(#pilot-glow)"/>
    <path d="M281 713 Q-99 879 -543 921 Q-242 910 -100 884 L-224 923 Q73 898 323 807Z" fill="url(#pilot-hot)" filter="url(#pilot-glow)"/>
    <path d="M284 730Q60 825 -375 908Q-106 880 19 847L-39 877Q147 846 310 796Z" fill="url(#pilot-hot)"/>
    <g stroke="url(#pilot-hot)" strokeLinecap="round">
      <path d="M255 707Q-228 878-841 916" strokeWidth="4"/>
      <path d="M317 823Q-41 972-603 969" strokeWidth="6"/>
      <path d="M6 903Q-292 973-748 946" strokeWidth="2"/>
    </g>
    <path d="M275 745Q-168 859-626 967 M278 755Q-114 962-713 981 M256 752Q-115 915-482 893" stroke="#acfffe" strokeWidth="8" strokeDasharray="1 27 1 67 1 48 1 16 1 94" strokeLinecap="round" opacity=".73"/>
  </svg>;
}

export function Pilot() {
  const { text } = useI18n();
  const { reduced } = useOrbitMotion();
  const airspace = useRef<HTMLDivElement>(null);
  const pilot = useRef<HTMLButtonElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const ship = useRef<HTMLSpanElement>(null);
  const jet = useRef<HTMLSpanElement>(null);
  const flight = useRef<ReturnType<typeof startFlight> | null>(null);
  const launch = useRef<ReturnType<typeof startLaunch> | null>(null);
  const input = useRef<string | number | null>(null);
  const [stage, setStage] = useState<"idle" | "pressed" | "coasting">("idle");
  const [second, setSecond] = useState<number | null>(null);
  const phase = second === null ? "idle" : second < 0 ? "count" : "flight";
  const label = second === null ? text("点火", "點火", "Ignite")
    : `T${second < 0 ? "−" : "+"} 00:${String(Math.abs(second)).padStart(2, "0")}`;

  const cancel = useCallback(() => {
    input.current = null;
    flight.current?.stop();
    flight.current = null;
    launch.current?.stop();
    launch.current = null;
    setSecond(null);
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
      launch.current?.stop();
    };
  }, [cancel]);

  useEffect(() => { cancel(); }, [reduced, cancel]);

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
    if (input.current !== null || launch.current) return;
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

  function toggleLaunch() {
    if (launch.current) return cancel();
    if (!pilot.current) return;
    cancel();
    launch.current = startLaunch(pilot.current, reduced, setSecond, cancel);
  }

  return <>
    <div ref={airspace} className="orbit-airspace" data-launch={second === null ? undefined : phase}
      data-flying={(!reduced && (stage !== "idle" || phase === "flight")) || undefined}>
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
      <button ref={pilot} type="button" className="orbit-pilot" aria-label={text("火箭猫加速飞行", "火箭貓加速飛行", "Boost rocket cat")} aria-pressed={stage === "pressed"}
        aria-disabled={second !== null || undefined} tabIndex={second === null ? undefined : -1}
        onPointerDown={e => {
          if (!e.isPrimary || e.button !== 0 || launch.current) return;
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
        onKeyUp={e => release(e.key)} onBlur={() => { if (!launch.current) cancel(); }}
        onClick={e => { if (e.detail === 0) { ignite("tap"); release("tap"); } }}>
        <canvas ref={canvas} className="pilot-wake" aria-hidden="true"/>
        <span ref={ship} className="pilot-ship">
          <img src="/orbit/pilot.webp" alt="" draggable={false} width="1260" height="972"/>
          <span ref={jet} className="pilot-jet" aria-hidden="true"><span/></span>
          {!reduced && phase === "flight" && <Exhaust/>}
        </span>
      </button>
    </div>
    <button type="button" className="pilot-ignition orbit-glass" data-phase={phase}
      aria-label={`${second === null ? text("口袋发射台", "口袋發射台", "Pocket launchpad") : text("取消飞行", "取消飛行", "Cancel flight")} · ${label}`}
      onKeyDown={e => { if (e.repeat && e.key === "Enter") e.preventDefault(); }} onClick={toggleLaunch}>
      <span className="pilot-power">
        {phase === "flight" ? <OrbitIcon name="rocket" size="59%"/> : <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor">
          <path d="M13 1.5c.5 5-5 7.1-4.3 11.3-1.7-.9-2.9-2.4-2.6-4.7C3.7 10.4 3 13.3 3.8 16.3c.8 3.2 3.6 5.4 6.6 5.9-2.2-2.2-2.2-4.8 1-8.1.4 1.9 1.6 2.2 2.4 3.8.9 1.5.8 3.1-.2 4.3 4.4-.8 7.3-4.5 6.3-10.1-.2-1.4-1-2.9-1.9-4.1.5 2.1-.3 3.1-1.1 3.7.7-4.2-1.3-8.1-3.9-10.2Z"/>
        </svg>}
      </span>
      <span aria-live="polite" aria-atomic="true">{label}</span>
    </button>
  </>;
}
