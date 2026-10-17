/** 人物与桌椅使用统一透视的两张前景插画，按滚动交叉淡入淡出。 */
export function StudioForeground() {
  return <div data-developer="">
    <img data-avatar="seated" src="/intro/workstation-seated.webp" width="850" height="850" alt="" draggable={false}/>
    <img data-avatar="standing" src="/intro/workstation-standing.webp" width="850" height="850" alt="" draggable={false} style={{ opacity: 0 }}/>
    <img className="intro-studio-ledge" src="/intro/studio-ledge.webp" width="950" height="220" alt="" draggable={false}/>
  </div>;
}
