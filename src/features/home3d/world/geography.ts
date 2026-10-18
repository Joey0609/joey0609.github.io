import { trenchSection } from "./siteLayout";
/** All coastal features share this surface, including the excavated launch apron. */
export const SEA_RADIUS = 1200;
export const STUDIO_HEADING = -0.85;
export const seaHeight = (x: number, z: number) =>
	-SEA_RADIUS + Math.sqrt(Math.max(1, SEA_RADIUS ** 2 - x * x - z * z));
const smooth = (a: number, b: number, v: number) => {
	const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
	return t * t * (3 - 2 * t);
};
// A concave inhabited bay, followed by the projecting launch headland.
const coast = [
	[38, 22],
	[12, 17],
	[-8, 2],
	[-27, -15],
	[-46, -3],
	[-64, 27],
	[-82, 47],
	[-96, 84],
	[-106, 90],
	[-118, 52],
	[-138, 18],
	[-166, 9],
	[-191, 32],
	[-220, 22],
	[-255, 12],
];
export function shoreX(z: number) {
	for (let i = 0; i < coast.length - 1; i++) {
		const [za, xa] = coast[i],
			[zb, xb] = coast[i + 1];
		if (z <= za && z >= zb) return xa + (xb - xa) * smooth(za, zb, z);
	}
	return z > 38 ? 22 : 12;
}
export const launchSite = { x: 65, z: -100, y: seaHeight(65, -100) + 3.2 };
export function surfaceHeight(x: number, z: number) {
	const d = shoreX(z) - x;
	const coastal = smooth(0, 4, d);
	const hill = 10.65 * Math.exp(-(x * x + z * z) / 340);
	const ridges =
		11 * Math.exp(-((x + 42) ** 2 + (z + 64) ** 2) / 950) +
		16 * Math.exp(-((x + 76) ** 2 + (z + 136) ** 2) / 1400);
	const folds =
		(0.45 + 0.35 * Math.sin(x * 0.27) * Math.cos(z * 0.19)) * smooth(5, 24, d);
	let y = seaHeight(x, z) + coastal * (1.4 + hill + ridges + folds);
	// Recess under the room: bedrock, masonry and joists occupy this space.
	const u = x * Math.cos(STUDIO_HEADING) - z * Math.sin(STUDIO_HEADING);
	const v = x * Math.sin(STUDIO_HEADING) + z * Math.cos(STUDIO_HEADING);
	const footing =
		(1 - smooth(4.5, 6, Math.abs(u))) * (1 - smooth(5.8, 7.8, Math.abs(v + 2)));
	y -= Math.max(0, y - 10.75) * footing;
	const apron =
		1 - smooth(9, 20, Math.hypot(x - launchSite.x, z - launchSite.z));
	y += (launchSite.y - 0.16 - y) * apron * coastal;
	// Open excavation through the headland: no terrain or slab across the gas path.
	const localX = x - launchSite.x,
		section = trenchSection(localX);
	const along = smooth(-1.8, -1.25, localX) * (1 - smooth(19, 23, localX));
	const t = Math.max(
		0,
		Math.min(
			1,
			(Math.abs(z - launchSite.z) - section.bottom) /
				(section.rim - section.bottom),
		),
	);
	const floor = launchSite.y + section.floor - 0.28;
	const cut = floor + (y - floor) * t * t;
	y -= Math.max(0, y - cut) * along;
	return y;
}
