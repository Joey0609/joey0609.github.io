import { useEffect, useRef, useState } from "react";

/** 固定工作室和人物分离；前景遮挡始终使用同一张底图，不随姿态淡化。 */
export function StudioForeground() {
  const root = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let current = true;
    const images = Array.from(root.current?.querySelectorAll<HTMLImageElement>("[data-studio-layer]") ?? []);
    // 先解码再交给分层动画，避免慢网中桌面或人物突然补进可见区域。
    Promise.all(images.map(image => image.decode())).then(() => { if (current) setReady(true); }).catch(() => { /* 保留完整后备插画，正文与导航不受影响。 */ });
    return () => { current = false; };
  }, []);
  return <div ref={root} data-developer="" className={ready ? "intro-studio-ready" : "intro-studio-loading"}>
    <img className="intro-studio-fixed" data-studio-layer="room" src="/intro/studio-empty-v2.webp" width="850" height="850" alt="" draggable={false}/>
    <img className="intro-actor-standing" data-studio-layer="standing" data-avatar="standing" src="/intro/character-standing-v2.webp" width="850" height="850" alt="" draggable={false} style={{ opacity: 0 }}/>
    <img className="intro-studio-table-front" data-studio-layer="table-front" src="/intro/studio-empty-v2.webp" width="850" height="850" alt="" draggable={false}/>
    <img className="intro-studio-rail-front" data-studio-layer="rail-front" src="/intro/studio-empty-v2.webp" width="850" height="850" alt="" draggable={false}/>
    <img className="intro-actor-seated" data-studio-layer="seated" data-avatar="seated" src="/intro/character-seated-v2.webp" width="850" height="850" alt="" draggable={false}/>
    <img className="intro-studio-chair-front" data-studio-layer="chair-front" src="/intro/studio-empty-v2.webp" width="850" height="850" alt="" draggable={false}/>
    <img className="intro-studio-edge" data-studio-layer="edge" src="/intro/studio-edge-v3.webp" width="1100" height="800" alt="" draggable={false}/>
    <img className="intro-studio-edge-back" data-studio-layer="wall-cap" src="/intro/studio-edge-v3.webp" width="1100" height="1000" alt="" draggable={false}/>
    {!ready && <img className="intro-studio-loading-poster" src="/intro/workstation-seated.webp" width="850" height="850" alt="" draggable={false}/>}
    <noscript><img className="intro-studio-fallback" src="/intro/workstation-seated.webp" width="850" height="850" alt=""/></noscript>
  </div>;
}
