import { useEffect, useMemo } from "react";
import { Color, IcosahedronGeometry } from "three";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import { orientStudio } from "../timeline";
import { surfaceHeight } from "./geography";
import { Beam, SurfaceMesh } from "./engineering";
import { Beveled, Rod } from "./forms";
import { StaticBatch } from "./StaticBatch";

/** Closed irregular rock shelf is joined into the hillside, below the timber structure. */
export function StudioFoundation() {
	const rock = useMemo(() => {
		const p: number[] = [],
			c: number[] = [],
			ix: number[] = [];
		const n = 96,
			rings = 12;
		for (let j = 0; j < rings; j++)
			for (let i = 0; i <= n; i++) {
				const a = (i / n) * Math.PI * 2,
					t = j / (rings - 1),
					ca = Math.cos(a),
					sa = Math.sin(a);
				const r =
					1 +
					0.025 * Math.sin(a * 11) +
					0.018 * Math.cos(a * 19 + j * 2) +
					0.12 * Math.sin(j * 2.7 + a * 7) * Math.sin(t * Math.PI);
				const x = Math.sign(ca) * Math.abs(ca) ** 0.42 * (5.05 + t * 1.6) * r;
				const z = -2 + Math.sign(sa) * Math.abs(sa) ** 0.42 * (6.5 + t * 2) * r;
				const world = orientStudio([x, 0, z]);
				const ground = Math.min(
					-1.4,
					surfaceHeight(world[0], world[2]) - 12 - 0.25,
				);
				const y =
					(-0.88 + 0.12 * Math.sin(a * 5)) * (1 - t) +
					ground * t -
					0.35 * Math.sin(j * 2 + a * 7) * Math.sin(t * Math.PI);
				p.push(x, y, z);
				const color = new Color(
					["#66757a", "#4d606d", "#77817e", "#53626b", "#7b8380", "#425866"][
						j % 6
					],
				);
				color.multiplyScalar(0.87 + 0.12 * Math.sin(a * 17 + j * 3));
				c.push(color.r, color.g, color.b);
				if (j < rings - 1 && i < n) {
					const k = j * (n + 1) + i;
					ix.push(k, k + 1, k + n + 1, k + 1, k + n + 2, k + n + 1);
				}
			}
		// Cover the shelf under the foundation, so there is no hollow underside.
		p.push(0, -0.9, -2);
		c.push(0.22, 0.28, 0.31);
		const center = p.length / 3 - 1;
		for (let i = 0; i < n; i++) ix.push(center, i + 1, i);
		return { vertices: p, indices: ix, colors: c };
	}, []);
	const crag = useMemo(() => {
		const g = new IcosahedronGeometry(1, 2),
			p = g.getAttribute("position");
		for (let i = 0; i < p.count; i++) {
			const x = p.getX(i),
				y = p.getY(i),
				z = p.getZ(i),
				r =
					1 +
					0.17 * Math.sin(x * 4 + y * 7) * Math.cos(z * 6) +
					0.07 * Math.sin(y * 13 + z * 4);
			p.setXYZ(i, x * r, y * r, z * r);
		}
		g.deleteAttribute("normal");
		g.deleteAttribute("uv");
		const merged = mergeVertices(g);
		g.dispose();
		merged.computeVertexNormals();
		return merged;
	}, []);
	useEffect(() => () => crag.dispose(), [crag]);
	return (
		<StaticBatch>
			<SurfaceMesh {...rock} color="#ffffff" />
			{/* Bearers and joists visibly meet the stone footings; no unsupported board. */}
			{[-3.75, 0, 3.75].map((x) => (
				<Beam
					key={`bearer${x}`}
					a={[x, -0.37, 3.75]}
					b={[x, -0.37, -7.85]}
					width={0.23}
					depth={0.3}
					color="#55483a"
				/>
			))}
			{Array.from({ length: 19 }, (_, i) => (
				<Beam
					key={`joist${i}`}
					a={[-4.33, -0.12, 3.7 - i * 0.63]}
					b={[4.33, -0.12, 3.7 - i * 0.63]}
					width={0.22}
					depth={0.14}
					color={i % 2 ? "#806042" : "#6d513b"}
				/>
			))}
			{[-3.75, 0, 3.75].flatMap((x) =>
				[-6.7, -1.8, 2.9].map((z) => (
					<group key={`${x}${z}`}>
						<Beveled
							at={[x, -0.72, z]}
							size={[0.73, 0.4, 0.72]}
							radius={0.035}
							color="#96958a"
						/>
						<Beveled
							at={[x, -0.52, z]}
							size={[0.79, 0.08, 0.79]}
							radius={0.015}
							color="#b1aa96"
						/>
						<Beam
							a={[x, -0.68, z - 0.25]}
							b={[x, -0.12, z - 1.05]}
							width={0.11}
							depth={0.11}
							color="#61503d"
						/>
						<Beam
							a={[x, -0.68, z + 0.25]}
							b={[x, -0.12, z + 1.05]}
							width={0.11}
							depth={0.11}
							color="#61503d"
						/>
						{[-0.23, 0.23].map((dx) => (
							<Rod
								key={dx}
								a={[x + dx, -0.53, z - 0.25]}
								b={[x + dx, -0.53, z + 0.25]}
								radius={0.018}
								color="#4d565b"
							/>
						))}
					</group>
				)),
			)}
			{/* Staggered stone face and a coping ledge in front of the rock shelf. */}
			{Array.from({ length: 3 }, (_, row) =>
				Array.from({ length: 19 }, (_, i) => (
					<Beveled
						key={`${row}${i}`}
						at={[-4.6 + i * 0.49 + (row % 2) * 0.2, -0.85 - row * 0.22, -8.04]}
						size={[0.465, 0.205, 0.38]}
						radius={0.025}
						color={["#667477", "#7b8280", "#8c8c7e", "#5c7077"][(i + row) % 4]}
					/>
				)),
			)}
			<Beveled
				at={[0, -0.66, -8.06]}
				size={[9.6, 0.12, 0.48]}
				radius={0.035}
				color="#80938f"
			/>
			{/* Interlocking angular crags create actual ledges and fractures in the cliff. */}
			{Array.from({ length: 38 }, (_, i) => {
				const noise = (v: number) => {
					const x = Math.sin(v * 127.1) * 43758.5453;
					return x - Math.floor(x);
				};
				const a = -2.95 + noise(i + 4) * 3.25,
					t = 0.12 + noise(i + 46) * 0.73,
					j = t * 11;
				const r =
					1 +
					0.025 * Math.sin(a * 11) +
					0.018 * Math.cos(a * 19 + j * 2) +
					0.12 * Math.sin(j * 2.7 + a * 7) * Math.sin(t * Math.PI);
				const x =
					Math.sign(Math.cos(a)) *
					Math.abs(Math.cos(a)) ** 0.42 *
					(5.05 + t * 1.6) *
					r;
				const z =
					-2 +
					Math.sign(Math.sin(a)) *
						Math.abs(Math.sin(a)) ** 0.42 *
						(6.5 + t * 2) *
						r;
				const world = orientStudio([x, 0, z]),
					ground = Math.min(
						-1.4,
						surfaceHeight(world[0], world[2]) - 12 - 0.25,
					);
				const y =
					(-0.88 + 0.12 * Math.sin(a * 5)) * (1 - t) +
					ground * t -
					0.35 * Math.sin(j * 2 + a * 7) * Math.sin(t * Math.PI);
				return (
					<mesh
						key={i}
						geometry={crag}
						position={[x * 0.92, y, -2 + (z + 2) * 0.92]}
						scale={[
							0.85 + noise(i + 2) * 0.55,
							0.25 + noise(i + 15) * 0.35,
							0.55 + noise(i + 78) * 0.5,
						]}
						rotation={[noise(i) * 0.3, a + Math.PI / 2, noise(i + 1) * 0.3]}
					>
						<meshStandardMaterial
							color={["#536a78", "#647a82", "#758681", "#435d6e"][i % 4]}
							roughness={1}
						/>
					</mesh>
				);
			})}
		</StaticBatch>
	);
}
