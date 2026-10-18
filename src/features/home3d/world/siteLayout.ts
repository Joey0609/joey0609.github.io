/** Local launch coordinates: exhaust runs in +X; Z is the cross-section. */
export function trenchSection(x: number) {
	const t = Math.max(0, Math.min(1, (x - 2) / 13)),
		s = t * t * (3 - 2 * t);
	return {
		floor: -2.4 + Math.max(0, x - 2) * 0.025,
		bottom: 1.12 + s * 0.82,
		rim: 1.75 + s * 1.4,
	};
}
export const TRENCH_LENGTH = 15;
