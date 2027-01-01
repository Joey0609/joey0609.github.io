import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useI18n } from "../../i18n/LocaleProvider";
import { useOrbitMotion } from "./MotionPreference";
import { startLaunch, startThrust, startWake } from "./pilotFlight";
import "./pilot.css";

const boostAt = 2_000, launchAt = 5_000;
type Stage = "idle" | "flame" | "boost" | "coasting" | "flight";
type Hold = { key: string | number; start: number; boost: number; launch: number };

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
  const thrust = useRef<ReturnType<typeof startThrust> | null>(null);
  const hold = useRef<Hold | null>(null);
  const [stage, setStage] = useState<Stage>("idle");
  const pressed = stage === "flame" || stage === "boost";
  const springActive = pressed || stage === "coasting";

  const clearHold = useCallback(() => {
    if (!hold.current) return;
    clearTimeout(hold.current.boost);
    clearTimeout(hold.current.launch);
    hold.current = null;
  }, []);

  const cancel = useCallback(() => {
    clearHold();
    setStage("idle");
  }, [clearHold]);

  // Keep one spring running through ignition, boost and the release bounce.
  useLayoutEffect(() => {
    if (!springActive || reduced || !ship.current || !jet.current) return;
    const motion = startThrust(ship.current, jet.current, cancel);
    thrust.current = motion;
    return () => {
      motion.stop();
      thrust.current = null;
    };
  }, [springActive, reduced, cancel]);

  useLayoutEffect(() => {
    if (stage === "boost" && !reduced && canvas.current) return startWake(canvas.current);
    if (stage === "flight" && pilot.current) return startLaunch(pilot.current, reduced, cancel);
  }, [stage, reduced, cancel]);

  useEffect(() => {
    const events = new AbortController();
    const { signal } = events;
    window.addEventListener("pointerdown", e => { if (!e.isPrimary && hold.current) cancel(); }, { capture: true, signal });
    window.addEventListener("blur", cancel, { signal });
    window.addEventListener("pagehide", cancel, { signal });
    window.addEventListener("resize", cancel, { signal });
    window.addEventListener("keydown", e => { if (e.key === "Escape") cancel(); }, { signal });
    document.addEventListener("visibilitychange", () => { if (document.hidden) cancel(); }, { signal });
    return () => {
      events.abort();
      clearHold();
    };
  }, [cancel, clearHold]);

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

  function takeOff() {
    // Once airborne, releasing this press must not interrupt the return flight.
    clearHold();
    setStage("flight");
  }

  function ignite(key: string | number) {
    if (hold.current || stage === "flight") return false;
    thrust.current?.reignite();
    hold.current = {
      key, start: performance.now(),
      boost: window.setTimeout(() => setStage("boost"), boostAt),
      launch: window.setTimeout(takeOff, launchAt),
    };
    setStage("flame");
    return true;
  }

  function release(key: string | number) {
    if (hold.current?.key !== key) return;
    if (performance.now() - hold.current.start >= launchAt) return takeOff();
    clearHold();
    thrust.current?.release();
    setStage(thrust.current ? "coasting" : "idle");
  }

  return (
    <div ref={airspace} className="orbit-airspace" data-launch={stage === "idle" ? undefined : stage}
      data-flying={(!reduced && (stage === "boost" || stage === "flight")) || undefined}>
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
      <button ref={pilot} type="button" className="orbit-pilot" aria-label={text("长按火箭猫起飞", "長按火箭貓起飛", "Press and hold to launch rocket cat")}
        aria-pressed={pressed} aria-disabled={stage === "flight" || undefined}
        onPointerDown={e => {
          if (e.isPrimary && e.button === 0 && ignite(e.pointerId)) e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerUp={e => release(e.pointerId)}
        onPointerCancel={e => { if (hold.current?.key === e.pointerId) cancel(); }}
        onLostPointerCapture={e => { if (hold.current?.key === e.pointerId) cancel(); }}
        onContextMenu={e => { if (hold.current) e.preventDefault(); }}
        onKeyDown={e => {
          if ((e.key !== " " && e.key !== "Enter") || e.ctrlKey || e.altKey || e.metaKey) return;
          e.preventDefault();
          if (!e.repeat) ignite(e.key);
        }}
        onKeyUp={e => release(e.key)} onBlur={() => { if (hold.current) cancel(); }}>
        <canvas ref={canvas} className="pilot-wake" aria-hidden="true"/>
        <span ref={ship} className="pilot-ship">
          <img src="/orbit/pilot.webp" alt="" draggable={false} width="1260" height="972"/>
          <span ref={jet} className="pilot-jet" aria-hidden="true"><span/></span>
          {!reduced && stage === "flight" && <Exhaust/>}
        </span>
      </button>
    </div>
  );
}
