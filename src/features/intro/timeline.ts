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

export function sampleScene(p: number, mobile = false) {
  const flight = ease(.435, .875, p);
  const rise = keyframes(p, [[0, 0], [.49, 0], [.56, -100], [.66, -390], [.78, -750], [1, -850]]);
  // 世界坐标始终保持，镜头从工作室拉远、越过露台，再追随同一枚火箭。
  const targetX = keyframes(p, [[0, mobile ? 430 : 460], [.12, mobile ? 510 : 550], [.28, mobile ? 700 : 760], [.38, 1240], [.445, 1370], [1, 1395]]);
  const zoom = keyframes(p, [[0, mobile ? 1.25 : 2.75], [.12, 1.8], [.27, 1.05], [.37, 1.15], [.445, 1.7], [.61, 1.7], [.74, 3.2], [.85, 2.8], [.97, 1.6], [1, 1.6]]);
  // 地面仍可见时不越过海岸画布边界；升空后再自然将主体移到镜头中央。
  const cx = mix(Math.min(targetX, 1600 - (mobile ? 230 : 800) / zoom), targetX, ease(.58, .7, p));
  const cy = keyframes(p, [[0, mobile ? 450 : 500], [.12, 460], [.28, 430], [.38, 500], [.445, 500], [.64, 430], [.7, 340], [.76, 320], [.88, 430], [1, 430]]) + rise;
  return { p, flight, rise, cx, cy, zoom, stand: ease(.12, .205, p), walk: ease(.205, .275, p), space: ease(.59, .72, p), stars: ease(.86, .975, p), ending: ease(.95, .99, p) };
}

export const chapters = [
  { at: 0, cn: "从这里，开始探索", tw: "從這裡，開始探索", en: "Where exploration begins" },
  { at: .25, cn: "脚踏实地，仰望星空", tw: "腳踏實地，仰望星空", en: "Feet on the ground. Eyes on the stars." },
  { at: .435, cn: "奔向远方", tw: "奔向遠方", en: "A little further" },
  { at: .56, cn: "向上，再向上", tw: "向上，再向上", en: "Up, and beyond" },
  { at: .76, cn: "让想象抵达", tw: "讓想像抵達", en: "Ideas, taking flight" },
  { at: .9, cn: "寻此苦旅，终抵群星", tw: "尋此苦旅，終抵群星", en: "Per aspera ad astra" },
] as const;
