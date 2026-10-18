import { launchSite, STUDIO_HEADING } from "./world/geography";

/** 纯进度采样：反向、刷新恢复与直接跳转均不依赖播放历史。 */
export type Vec3 = [number, number, number];
export const clamp = (v: number) => Math.max(0, Math.min(1, v));
export const ramp = (a: number, b: number, p: number) => {
	const t = clamp((p - a) / (b - a));
	return t * t * (3 - 2 * t);
};
export const launch: Vec3 = [launchSite.x, launchSite.y, launchSite.z];
export const studio: Vec3 = [0, 12, 0];
/** 工作室固定朝向发射湾；只变换建筑/人物和相机锚点，不随进度搬移地形。 */
export const STUDIO_YAW = STUDIO_HEADING;
export function orientStudio(p: Vec3): Vec3 {
	const c = Math.cos(STUDIO_YAW),
		s = Math.sin(STUDIO_YAW);
	return [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c];
}

export const checkpoints = [0, 0.24, 0.36, 0.45, 0.59, 0.73, 0.84, 0.94, 1];
const lerp = (a: Vec3, b: Vec3, t: number): Vec3 =>
	a.map((v, i) => v + (b[i] - v) * t) as Vec3;
function track(p: number, values: Vec3[]): Vec3 {
	const i = Math.max(
		0,
		checkpoints.findIndex(
			(v, i) => i < checkpoints.length - 1 && p >= v && p <= checkpoints[i + 1],
		),
	);
	return lerp(
		values[i],
		values[i + 1],
		ramp(checkpoints[i], checkpoints[i + 1], p),
	);
}
export function sampleScene(
	input: number,
	viewport: { width: number; height: number },
) {
	const p = clamp(Number.isFinite(input) ? input : 0);
	const altitude = 135 * ramp(0.49, 0.86, p);
	const rocket: Vec3 = [launch[0], launch[1] + altitude, launch[2]];
	const release = ramp(0.79, 0.88, p);
	const satelliteCenter: Vec3 = [
		launch[0],
		rocket[1] + 7.8 + (150 - rocket[1] - 7.8) * release,
		launch[2],
	];
	const narrow = viewport.width / viewport.height < 0.8;
	const camera = track(p, [
		orientStudio(narrow ? [1, 14.5, 3.5] : [0.6, 14.25, 1.4]),
		orientStudio(narrow ? [6.4, 15.3, 0.6] : [9, 15.7, -2]),
		[16, 27, 3],
		[launch[0] + 19, launch[1] + 11, launch[2] + 28],
		[launch[0] + 21, 54, launch[2] + 29],
		[launch[0] + 16, 145, launch[2] + 26],
		[launch[0] + 20, 175, launch[2] + 44],
		[launch[0] + 78, 245, launch[2] + 170],
		[launch[0] + 110, 300, launch[2] + 270],
	]);
	const target = track(p, [
		orientStudio(narrow ? [-0.6, 13.65, -0.4] : [-0.4, 13.55, -1]),
		orientStudio(narrow ? [3, 12.8, -7.7] : [3, 12.9, -9]),
		[36, 0, -80],
		[launch[0], launch[1] + 4, launch[2]],
		[launch[0], rocket[1] + 5, launch[2]],
		[launch[0], rocket[1] + 6, launch[2]],
		satelliteCenter,
		satelliteCenter,
		[20, 130, -30],
	]);
	// 竖屏使用独立的近景/站姿机位，主体、桌椅与栏杆保持同一世界坐标。
	const position = camera;
	return {
		p,
		position,
		target,
		rocket,
		altitude,
		fov: narrow ? 48 + 7 * ramp(0.14, 0.24, p) * (1 - ramp(0.28, 0.36, p)) : 43,
		standing: ramp(0.14, 0.24, p),
		countdown:
			p < 0.4 || p >= 0.49
				? null
				: Math.max(0, 3 - Math.floor((p - 0.4) / 0.0225)),
		tower: (Math.PI / 9) * ramp(0.43, 0.49, p),
		separation: ramp(0.67, 0.73, p),
		fairing: ramp(0.73, 0.78, p),
		release: ramp(0.79, 0.88, p),
		starlight: ramp(0.88, 0.97, p),
		satelliteCenter,
		satellites: Array.from({ length: 12 }, (_, i): Vec3 => {
			const angle = i * 2.399963;
			const spread = ramp(0.79, 0.97, p) * (5 + i * 1.3);
			return [
				launch[0] + Math.cos(angle) * spread,
				satelliteCenter[1] +
					Math.sin(angle) * spread * 0.65 +
					(i - 5.5) * 0.07 * (1 - release),
				launch[2] + (i - 5.5) * ramp(0.79, 0.97, p) * 2,
			];
		}),
	};
}
export type SceneSample = ReturnType<typeof sampleScene>;
