import { PerspectiveCamera, Vector3 } from "three";
import assert from "node:assert/strict";
import {
	sampleScene,
	checkpoints,
	orientStudio,
	launch,
} from "../../src/features/home3d/timeline.ts";
for (const viewport of [
	{ width: 1440, height: 900 },
	{ width: 390, height: 844 },
]) {
	const progress = Array.from({ length: 1001 }, (_, i) => i / 1000);
	assert.deepEqual(
		progress.map((p) => sampleScene(p, viewport)),
		[...progress]
			.reverse()
			.map((p) => sampleScene(p, viewport))
			.reverse(),
	);
	for (const p of [
		...checkpoints,
		0.14,
		0.24,
		0.49,
		0.67,
		0.73,
		0.78,
		0.79,
		0.88,
		0.97,
	]) {
		const a = sampleScene(p - 1e-7, viewport),
			b = sampleScene(p + 1e-7, viewport);
		for (const key of ["position", "target", "rocket"] as const) {
			assert(
				Math.hypot(...a[key].map((v, i) => v - b[key][i])) < 0.01,
				`${key} discontinuity at ${p}`,
			);
		}
		for (let i = 0; i < a.satellites.length; i++) {
			assert(
				Math.hypot(...a.satellites[i].map((v, j) => v - b.satellites[i][j])) <
					0.01,
				`satellite ${i} discontinuity at ${p}`,
			);
		}
	}
	assert(
		Math.abs(sampleScene(1, viewport).tower - Math.PI / 9) < 1e-10,
		"Tower must retreat away from the vehicle, capped at 20 degrees",
	);
	assert.equal(sampleScene(0.84, viewport).satellites.length, 12);
	assert.deepEqual(sampleScene(-2, viewport), sampleScene(0, viewport));
	assert.deepEqual(sampleScene(NaN, viewport), sampleScene(0, viewport));
}
console.log(
	"Desktop/mobile: 1001 forward/reverse samples match; camera, target, rocket and satellites continuous across boundaries.",
);

// The pad, coastline and channel must agree in world space; prevent another floating site.
const { launchSite, seaHeight, shoreX, surfaceHeight } = await import(
	"../../src/features/home3d/world/geography.ts"
);
assert(
	shoreX(-27) < shoreX(-100) - 60,
	"The inhabited bay must remain concave",
);
assert(
	Math.abs(
		surfaceHeight(launchSite.x - 3, launchSite.z) - (launchSite.y - 0.16),
	) < 0.01,
	"Tower footing must rest on the graded peninsula",
);
assert(
	surfaceHeight(launchSite.x, launchSite.z) < launchSite.y - 2,
	"The flame trench must remain excavated under the nozzle",
);
const { trenchSection } = await import(
	"../../src/features/home3d/world/siteLayout.ts"
);
for (let z = 30; z >= -245; z -= 2.5) {
	const x = shoreX(z),
		gap = surfaceHeight(x, z) - seaHeight(x, z);
	const mouth =
		x > launchSite.x &&
		Math.abs(z - launchSite.z) < trenchSection(x - launchSite.x).rim;
	assert(
		mouth ? gap <= 0.01 : Math.abs(gap) < 0.01,
		`Shore must meet water; the open trench mouth may be submerged, z=${z}`,
	);
}
for (const local of [
	[0, 0],
	[4, 3],
	[-4, -7],
] as const) {
	const p = orientStudio([local[0], 0, local[1]]);
	assert(
		surfaceHeight(p[0], p[2]) < 11.9,
		"Ground must not intersect the studio floor",
	);
}

console.log(
	"Coastal geography: concave bay, grounded tower, open trench and shoreline/water contact pass.",
);

for (const viewport of [
	{ width: 1440, height: 900 },
	{ width: 320, height: 844 },
	{ width: 390, height: 844 },
]) {
	const s = sampleScene(0.24, viewport),
		camera = new PerspectiveCamera(
			s.fov,
			viewport.width / viewport.height,
			0.1,
			1800,
		);
	camera.position.set(...s.position);
	camera.lookAt(...s.target);
	camera.updateMatrixWorld();
	for (const [name, position] of [
		["standing person", orientStudio([2, 14.1, -6.5])],
		["distant launch", [launch[0], launch[1] + 4.5, launch[2]]],
	] as const) {
		const point = new Vector3(...position).project(camera);
		assert(
			Math.abs(point.x) < 0.96 && Math.abs(point.y) < 0.96,
			`${name} outside terrace frame at ${viewport.width}px`,
		);
	}
}
console.log(
	"Terrace framing: person and distant launch remain visible on desktop and 320/390px portrait.",
);

for (let x = -1; x <= 15; x += 0.5) {
	const bottom = launchSite.y + trenchSection(x).floor;
	assert(
		bottom > seaHeight(launchSite.x + x, launchSite.z) + 0.25,
		"The lined flame trench must remain above the ocean",
	);
}
console.log(
	"Dry flame trench: modeled floor clears the ocean along its full length.",
);
