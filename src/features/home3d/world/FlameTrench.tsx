import { useMemo } from "react";
import { CatmullRomCurve3, Color, Vector3 } from "three";
import { launch, type Vec3 } from "../timeline";
import { trenchSection, TRENCH_LENGTH } from "./siteLayout";
import { surfaceHeight } from "./geography";
import { SurfaceMesh } from "./engineering";
import { Beveled, Curve, Rod } from "./forms";

function builder() {
	const vertices: number[] = [],
		indices: number[] = [],
		colors: number[] = [];
	const quad = (a: Vec3, b: Vec3, c: Vec3, d: Vec3, color: string) => {
		const k = vertices.length / 3,
			col = new Color(color);
		vertices.push(...a, ...b, ...c, ...d);
		for (let i = 0; i < 4; i++) colors.push(col.r, col.g, col.b);
		indices.push(k, k + 1, k + 2, k, k + 2, k + 3);
	};
	return { vertices, indices, colors, quad };
}
function rimHeight(x: number, side: number) {
	const p = trenchSection(x);
	return Math.max(
		p.floor + 0.65,
		surfaceHeight(launch[0] + x, launch[2] + side * (p.rim + 0.23)) -
			launch[1] +
			0.08,
	);
}
function wallPoint(x: number, t: number, side: number, inset = 0): Vec3 {
	const p = trenchSection(x),
		top = rimHeight(x, side);
	return [
		x,
		p.floor + (top - p.floor) * t,
		side * (p.bottom + (p.rim - p.bottom) * t - inset),
	];
}
/** Physical flared cross-section: open throat, inclined refractory walls and a low outlet. */
export function FlameTrench() {
	const shell = useMemo(() => {
		const g = builder();
		for (let i = 0; i < 80; i++) {
			const x = -1.45 + (i * (TRENCH_LENGTH + 1.45)) / 80,
				xx = -1.45 + ((i + 1) * (TRENCH_LENGTH + 1.45)) / 80;
			const a = trenchSection(x),
				b = trenchSection(xx);
			g.quad(
				[x, a.floor, -a.bottom],
				[xx, b.floor, -b.bottom],
				[xx, b.floor, b.bottom],
				[x, a.floor, a.bottom],
				"#4b5353",
			);
			for (const side of [-1, 1]) {
				const low = wallPoint(x, 0, side),
					high = wallPoint(x, 1, side),
					ll = wallPoint(xx, 0, side),
					hh = wallPoint(xx, 1, side);
				g.quad(low, ll, hh, high, "#6e746e");
				g.quad(
					high,
					hh,
					[hh[0], hh[1], hh[2] + side * 0.38],
					[high[0], high[1], high[2] + side * 0.38],
					"#9b9d8e",
				);
				g.quad(
					[high[0], high[1], high[2] + side * 0.38],
					[hh[0], hh[1], hh[2] + side * 0.38],
					[xx, b.floor - 0.25, hh[2] + side * 0.38],
					[x, a.floor - 0.25, high[2] + side * 0.38],
					"#687671",
				);
			}
		}
		return g;
	}, []);
	const lining = useMemo(() => {
		const g = builder();
		for (const side of [-1, 1])
			for (let row = 0; row < 16; row++)
				for (let i = 0; i < 120; i++) {
					const dx = (TRENCH_LENGTH + 1.45) / 120;
					const x = -1.45 + dx * (i + (row % 2) * 0.5) + 0.003,
						xx = Math.min(TRENCH_LENGTH, x + dx - 0.006);
					if (x >= xx) continue;
					const a = row / 16 + 0.002,
						b = (row + 1) / 16 - 0.002;
					g.quad(
						wallPoint(x, a, side, 0.018),
						wallPoint(xx, a, side, 0.018),
						wallPoint(xx, b, side, 0.018),
						wallPoint(x, b, side, 0.018),
						new Color("#a0947d")
							.multiplyScalar(0.9 + 0.08 * Math.sin(i * 23.17 + row * 127.37))
							.getStyle(),
					);
				}
		// Concrete expansion panels and darker exhaust streaks on the dry floor.
		for (let i = 0; i < 24; i++)
			for (let j = 0; j < 8; j++) {
				const x = 1.65 + (i * 13.35) / 24 + 0.008,
					xx = 1.65 + ((i + 1) * 13.35) / 24 - 0.008;
				const a = trenchSection(x),
					b = trenchSection(xx),
					u = -1 + j * 0.25 + 0.006,
					v = -1 + (j + 1) * 0.25 - 0.006;
				const color =
					Math.abs((u + v) / 2) < 0.36
						? "#343d40"
						: new Color("#68706a")
								.multiplyScalar(0.92 + 0.05 * Math.sin(i * 23 + j * 7))
								.getStyle();
				g.quad(
					[x, a.floor + 0.014, a.bottom * u],
					[xx, b.floor + 0.014, b.bottom * u],
					[xx, b.floor + 0.014, b.bottom * v],
					[x, a.floor + 0.014, a.bottom * v],
					color,
				);
			}
		return g;
	}, []);
	const deflector = useMemo(() => {
		const curve = new CatmullRomCurve3(
			[
				[-1.08, -0.22],
				[-0.87, -0.64],
				[-0.5, -1.25],
				[0.03, -1.88],
				[0.7, -2.22],
				[1.5, -2.4],
			].map(([x, y]) => new Vector3(x, y, 0)),
		);
		const points = curve.getPoints(64),
			g = builder();
		for (let i = 0; i < 64; i++)
			for (let j = 0; j < 16; j++) {
				const a = points[i],
					b = points[i + 1],
					z = -1.1 + (j * 2.2) / 16,
					zz = z + 2.2 / 16;
				g.quad(
					[a.x, a.y, z],
					[b.x, b.y, z],
					[b.x, b.y, zz],
					[a.x, a.y, zz],
					"#4b5050",
				);
			}
		for (const z of [-1.1, 1.1])
			for (let i = 0; i < 64; i++) {
				const a = points[i],
					b = points[i + 1];
				g.quad(
					[a.x, a.y, z],
					[b.x, b.y, z],
					[b.x - 0.13, b.y - 0.09, z],
					[a.x - 0.13, a.y - 0.09, z],
					"#74796e",
				);
			}
		// Steel cladding plates, seams and their individual bolted attachment rows.
		const panels = builder(),
			bolts: Vec3[] = [];
		for (let row = 0; row < 10; row++)
			for (let col = 0; col < 7; col++) {
				const a = curve.getPoint(row / 10 + 0.004),
					b = curve.getPoint((row + 1) / 10 - 0.004);
				const z = -1.09 + (col * 2.18) / 7 + 0.006,
					zz = z + 2.18 / 7 - 0.012;
				panels.quad(
					[a.x + 0.008, a.y + 0.003, z],
					[b.x + 0.008, b.y + 0.003, z],
					[b.x + 0.008, b.y + 0.003, zz],
					[a.x + 0.008, a.y + 0.003, zz],
					new Color("#5e665f")
						.multiplyScalar(0.86 + 0.12 * Math.sin(row * 21.3 + col * 7.4))
						.getStyle(),
				);
				if (row % 2 === 0)
					bolts.push(
						[a.x + 0.025, a.y + 0.026, z + 0.04],
						[a.x + 0.025, a.y + 0.026, zz - 0.04],
					);
			}
		return {
			shell: g,
			panels,
			bolts,
			points: points.map((p) => [p.x - 0.15, p.y - 0.11, 0] as Vec3),
		};
	}, []);
	return (
		<group>
			<SurfaceMesh {...shell} color="#ffffff" />
			<SurfaceMesh {...lining} color="#ffffff" />
			<SurfaceMesh {...deflector.shell} color="#ffffff" />
			<SurfaceMesh {...deflector.panels} color="#ffffff" />
			{[-0.9, -0.45, 0, 0.45, 0.9].map((z) => (
				<Curve
					key={z}
					points={deflector.points.map(([x, y]) => [x, y, z])}
					radius={0.035}
					color="#5d6869"
				/>
			))}
			{deflector.bolts.map((at, i) => (
				<mesh key={i} position={at}>
					<sphereGeometry args={[0.017, 6, 4]} />
					<meshStandardMaterial color="#b2ad91" />
				</mesh>
			))}
			<Rod
				a={[-1.12, -0.1, -1.2]}
				b={[-1.12, -0.1, 1.2]}
				radius={0.065}
				color="#8c9b96"
			/>
			{Array.from({ length: 14 }, (_, i) => (
				<Rod
					key={i}
					a={[-1.1, -0.1, -1.04 + i * 0.16]}
					b={[-0.92, -0.06, -1.04 + i * 0.16]}
					radius={0.016}
					endRadius={0.022}
					color="#b5bfb3"
				/>
			))}
			{[-1, 1].map((side) => (
				<group key={side}>
					<Curve
						points={Array.from({ length: 22 }, (_, i): Vec3 => {
							const x = -3 + (i * 17.6) / 21,
								p = trenchSection(x);
							return [x, rimHeight(x, side) + 0.13, side * (p.rim + 0.23)];
						})}
						radius={0.055}
						color="#8a9b96"
					/>
					{Array.from({ length: 17 }, (_, i) => {
						const x = -0.8 + i * 0.87,
							p = trenchSection(x),
							y = rimHeight(x, side);
						return (
							<group key={i}>
								<Rod
									a={[x, y + 0.13, side * (p.rim + 0.23)]}
									b={[x, y + 0.16, side * (p.rim - 0.02)]}
									radius={0.016}
									color="#c0c7af"
								/>
								<Beveled
									at={[x, y + 0.04, side * (p.rim + 0.42)]}
									size={[0.13, 0.07, 0.15]}
									radius={0.012}
									color={i % 2 ? "#d0aa52" : "#59636a"}
								/>
							</group>
						);
					})}
					{/* Tapering buttresses embed the wing walls into the graded ground. */}
					{Array.from({ length: 7 }, (_, i) => {
						const x = 0.2 + i * 2.2,
							p = trenchSection(x),
							y = rimHeight(x, side);
						const g = builder();
						const a: Vec3 = [x - 0.15, y - 0.08, side * (p.rim + 0.35)],
							b: Vec3 = [x + 0.15, y - 0.08, side * (p.rim + 0.35)],
							c: Vec3 = [x + 0.15, p.floor - 0.15, side * (p.rim + 1)],
							d: Vec3 = [x - 0.15, p.floor - 0.15, side * (p.rim + 1)];
						g.quad(a, b, c, d, "#7e8980");
						g.quad(
							d,
							c,
							[c[0], c[1], side * (p.rim + 0.36)],
							[d[0], d[1], side * (p.rim + 0.36)],
							"#61736f",
						);
						g.quad(
							a,
							d,
							[d[0], d[1], side * (p.rim + 0.36)],
							[a[0], p.floor - 0.15, a[2]],
							"#6d7a75",
						);
						g.quad(
							b,
							c,
							[c[0], c[1], side * (p.rim + 0.36)],
							[b[0], p.floor - 0.15, b[2]],
							"#6d7a75",
						);
						return <SurfaceMesh key={i} {...g} color="#ffffff" />;
					})}
				</group>
			))}
		</group>
	);
}
