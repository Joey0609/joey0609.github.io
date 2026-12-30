import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useI18n } from "../../i18n/LocaleProvider";
import { OrbitIcon } from "./OrbitIcon";

// The slider is usable before the first play, without fetching audio metadata.
const trackSeconds = 298.807;
const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;

export function MusicPlayer() {
  const { text, locale } = useI18n();
  const audio = useRef<HTMLAudioElement>(null);
  const slider = useRef<HTMLInputElement>(null);
  const pendingSeek = useRef<number | null>(null);
  const [duration, setDuration] = useState(trackSeconds);
  const [position, setPosition] = useState(0);
  const [state, setState] = useState<"paused" | "loading" | "playing" | "error">("paused");
  const active = state === "playing" || state === "loading";
  const title = text("卡农", "卡農", "Canon");
  const elapsed = clock(position);
  const total = clock(Math.round(duration));

  useEffect(() => {
    const player = audio.current!;
    const input = slider.current!;
    const events = new AbortController();
    // Preview the drag with React; seek once on release. WebKit taps can omit change.
    function commitSeek() {
      if (pendingSeek.current === null || !player.readyState || player.error) return;
      player.currentTime = pendingSeek.current;
      pendingSeek.current = null;
    }
    for (const event of ["change", "pointerup", "pointercancel", "blur"]) {
      input.addEventListener(event, commitSeek, { signal: events.signal });
    }
    player.addEventListener("loadedmetadata", commitSeek, { signal: events.signal });
    return () => {
      events.abort();
      player.pause();
    };
  }, []);

  function toggle() {
    const player = audio.current!;
    if (!player.paused) {
      player.pause();
      return;
    }
    // WebKit can fetch an assigned source despite preload="none".
    if (!player.src) player.src = player.dataset.src!;
    else if (player.error) player.load();
    setState("loading");
    player.play().catch(error => {
      if (error.name !== "AbortError") setState("error");
    });
  }

  return <div className="orbit-music orbit-glass" data-state={state}>
    <audio ref={audio} preload="none" data-src="/orbit/canon.m4a"
      onLoadedMetadata={({ currentTarget: player }) => {
        if (Number.isFinite(player.duration) && player.duration > 0) setDuration(player.duration);
      }}
      onTimeUpdate={({ currentTarget: player }) => {
        if (pendingSeek.current === null && !player.ended) setPosition(player.currentTime);
      }}
      onPlaying={() => setState("playing")}
      onWaiting={e => { if (!e.currentTarget.paused) setState("loading"); }}
      onPause={e => { if (e.currentTarget.paused && !e.currentTarget.error) setState("paused"); }}
      onEnded={() => { setPosition(0); setState("paused"); }}
      onError={() => setState("error")}/>
    <button type="button" className="music-toggle" onClick={toggle} aria-busy={state === "loading"}
      aria-label={active ? text("暂停卡农", "暫停卡農", "Pause Canon") : text("播放卡农", "播放卡農", "Play Canon")}>
      <span className="orbit-play"><OrbitIcon name={active ? "pause" : "play"} size="1.25em"/></span>
    </button>
    <span className="music-record" aria-hidden="true"/>
    <div className="music-info">
      <div className="music-line">
        <span><b>{title}</b>{locale !== "en" && " Canon"}</span>
        {state === "error" ? <small role="alert">{text("播放失败", "播放失敗", "Play failed")}</small>
          : <small>{elapsed}<span className="music-total"> / {total}</span></small>}
      </div>
      <div className="music-track" style={{ "--played": `${position / duration * 100}%` } as CSSProperties}>
        <input ref={slider} type="range" min={0} max={Math.round(duration)} step={1} value={Math.round(position)}
          aria-label={text("卡农播放进度", "卡農播放進度", "Canon playback position")} aria-valuetext={`${elapsed} / ${total}`}
          onChange={event => {
            pendingSeek.current = Math.min(duration, event.currentTarget.valueAsNumber);
            setPosition(pendingSeek.current);
          }}/>
      </div>
    </div>
  </div>;
}
