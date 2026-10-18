/** 所有素材使用同一套设计坐标；相机变化不改变对象的落点。 */
export const sceneLayout = {
  width: 1600,
  height: 900,
  horizon: 436,
  studio: { x: 40, y: 0, width: 850, height: 850 },
  launchPad: { x: 1420, y: 610 },
  rocket: { axisX: 160, engineY: 878, padY: 930, scale: .2 },
} as const;

/** HTML 合成图层与 SVG 共用投影。z=0 的 3D 矩阵保留平面坐标并利于独立合成。 */
export function projectPlane(scale: number, x: number, y: number) {
  return `matrix3d(${scale},0,0,0,0,${scale},0,0,0,0,1,0,${x * scale},${y * scale},0,1)`;
}
