import { sceneLayout } from "./sceneLayout";

/** 所有运镜与任务事件均按进度求值，支持直接定位和反向回看。 */
export const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const ease = (a: number, b: number, p: number) => { const t = clamp((p - a) / (b - a)); return t * t * (3 - 2 * t); };

export function keyframes(p: number, points: readonly (readonly [number, number])[]): number {
  for (let i = 1; i < points.length; i++) {
    if (p <= points[i][0]) return mix(points[i - 1][1], points[i][1], ease(points[i - 1][0], points[i][0], p));
  }
  return points[points.length - 1][1];
}

export function sampleScene(p: number, mobile = false, aspect = 1600 / 900) {
  const flight = ease(.435, .875, p);
  // 一条三次贝塞尔轨迹：竖直离台，逐渐侧向加速，释放载荷前到达水平。
  // 姿态取轨迹切线，不在每个角度关键帧暂停，也不把整幅背景一起旋转。
  const t = ease(.49, .74, p), u = 1 - t;
  const driftX = 3 * u * t * t * 180 + t * t * t * 650 + 420 * ease(.74, 1, p);
  const rise = -3 * u * u * t * 560 - 3 * u * t * t * 850 - t * t * t * 850;
  const tangentX = 6 * u * t * 180 + 3 * t * t * 470;
  const tangentY = 3 * u * u * 560 + 6 * u * t * 290 + 0;
  const pitch = Math.atan2(tangentX, tangentY) * 180 / Math.PI;
  const angle = pitch * Math.PI / 180;
  const vehicleLift = -75 * ease(.16, .43, clamp(flight / .84));
  const focusLocalX = mix(160, 241, ease(.76, .85, p));
  const focusLocalY = keyframes(p, [[0, 450], [.61, 450], [.74, 170], [.85, 409], [1, 409]]) + vehicleLift;
  const dx = focusLocalX - sceneLayout.rocket.axisX, dy = focusLocalY - sceneLayout.rocket.engineY;
  const engineX = sceneLayout.launchPad.x + driftX;
  const engineY = sceneLayout.launchPad.y - (sceneLayout.rocket.padY - sceneLayout.rocket.engineY) * sceneLayout.rocket.scale + rise;
  const focusX = engineX + (dx * Math.cos(angle) - dy * Math.sin(angle)) * sceneLayout.rocket.scale;
  const focusY = engineY + (dx * Math.sin(angle) + dy * Math.cos(angle)) * sceneLayout.rocket.scale;
  const approach = ease(.28, .445, p);
  const introX = keyframes(p, [[0, mobile ? 430 : 460], [.12, mobile ? 510 : 550], [.28, mobile ? 700 : 760], [1, mobile ? 700 : 760]]);
  const introY = keyframes(p, [[0, mobile ? 500 : 550], [.12, 460], [.28, 430], [1, 430]]);
  const leftOffset = keyframes(p, [[0, mobile ? 24 : 90], [.61, mobile ? 24 : 90], [.74, mobile ? 15 : 60], [.85, 0], [1, 0]]);
  const cx = mix(introX, focusX + leftOffset, approach);
  const cy = mix(introY, focusY + mix(-17.6, 0, ease(.49, .74, p)), approach);
  // 火箭局部比例固定；海岸、发射台和火箭的放大只来自这一个相机缩放。
  const zoom = keyframes(p, [[0, mobile ? 1.05 : 1.35], [.12, 1.2], [.27, 1.05], [.37, 1.5], [.445, 3.12], [.61, 2.925], [.74, 3.9], [.85, 3.38], [.97, 2.6], [1, 2.6]])
    * mix(1, Math.min(1, (1600 / 900) / aspect), ease(.30, .42, p));
  return { p, flight, rise, driftX, pitch, engineX, engineY, cx, cy, zoom, space: ease(.59, .72, p), stars: ease(.86, .975, p), ending: ease(.95, .99, p) };
}

export const chapters = [
  { at: 0, cn: "从这里，开始探索", tw: "從這裡，開始探索", en: "Where exploration begins" },
  { at: .25, cn: "脚踏实地，仰望星空", tw: "腳踏實地，仰望星空", en: "Feet on the ground. Eyes on the stars." },
  { at: .435, cn: "奔向远方", tw: "奔向遠方", en: "A little further" },
  { at: .56, cn: "向上，再向上", tw: "向上，再向上", en: "Up, and beyond" },
  { at: .76, cn: "让想象抵达", tw: "讓想像抵達", en: "Ideas, taking flight" },
  { at: .9, cn: "寻此苦旅，终抵群星", tw: "尋此苦旅，終抵群星", en: "Per aspera ad astra" },
] as const;


