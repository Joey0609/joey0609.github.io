import { useEffect, useMemo } from "react";
import {
	Color,
	BufferGeometry,
	CatmullRomCurve3,
	Float32BufferAttribute,
	Vector3,
} from "three";
import { Beveled, Curve, Ellipsoid, Loft } from "./forms";
import type { Vec3 } from "../timeline";

const cloth = "#34485e",
	lightCloth = "#455c74",
	seam = "#65778b",
	skin = "#efbe9d",
	hair = "#171d28",
	trousers = "#303e4f";
/** 衣袖/裤腿沿整条骨段的平滑曲线构建，关节没有外露端盖或独立球体。 */
function BendTube({
	points,
	radii,
	color,
	highlight = color,
}: {
	points: Vec3[];
	radii: [number, number, number];
	color: string;
	highlight?: string;
}) {
	const geometry = useMemo(() => {
		const curve = new CatmullRomCurve3(
				points.map((p) => new Vector3(...p)),
				false,
				"centripetal",
			),
			frames = curve.computeFrenetFrames(28, false),
			positions: number[] = [],
			colors: number[] = [],
			indices: number[] = [];
		const n = 24;
		for (let j = 0; j <= 28; j++) {
			const t = j / 28,
				p = curve.getPointAt(t);
			const r =
				t < 0.5
					? radii[0] + (radii[1] - radii[0]) * t * 2
					: radii[1] + (radii[2] - radii[1]) * (t - 0.5) * 2;
			for (let i = 0; i <= n; i++) {
				const a = (i / n) * Math.PI * 2,
					fold = 1 + 0.025 * Math.sin(t * 23 + a * 3);
				const q = p
					.clone()
					.addScaledVector(frames.normals[j], Math.cos(a) * r * fold)
					.addScaledVector(frames.binormals[j], Math.sin(a) * r * fold * 0.94);
				positions.push(q.x, q.y, q.z);
				const c = new Color(color).lerp(
					new Color(highlight),
					Math.max(0, t - 0.35) * 0.6,
				);
				colors.push(c.r, c.g, c.b);
				if (j < 28 && i < n) {
					const k = j * (n + 1) + i;
					indices.push(k, k + n + 1, k + 1, k + 1, k + n + 1, k + n + 2);
				}
			}
		}
		const g = new BufferGeometry();
		g.setAttribute("position", new Float32BufferAttribute(positions, 3));
		g.setAttribute("color", new Float32BufferAttribute(colors, 3));
		g.setIndex(indices);
		g.computeVertexNormals();
		return g;
	}, [points, radii, color, highlight]);
	useEffect(() => () => geometry.dispose(), [geometry]);
	return (
		<mesh geometry={geometry} castShadow>
			<meshStandardMaterial vertexColors roughness={1} side={2} />
		</mesh>
	);
}
function HairLock({
	points,
	width,
	index,
}: {
	points: Vec3[];
	width: number;
	index: number;
}) {
	const curve = useMemo(
		() => new CatmullRomCurve3(points.map((p) => new Vector3(...p))),
		[points],
	);
	// 弯曲的尖梢发束：沿曲线递减半径，横截面扁化形成片束轮廓。
	const geometry = useMemo(() => {
		const vertices: number[] = [],
			indices: number[] = [];
		const frames = curve.computeFrenetFrames(12, false),
			n = 8;
		for (let j = 0; j <= 12; j++) {
			const t = j / 12,
				p = curve.getPointAt(t),
				w = width * Math.pow(1 - t, 0.7) + 0.0005;
			for (let i = 0; i <= n; i++) {
				const a = (i / n) * Math.PI * 2,
					q = p
						.clone()
						.addScaledVector(frames.normals[j], Math.cos(a) * w)
						.addScaledVector(frames.binormals[j], Math.sin(a) * w * 0.46);
				vertices.push(q.x, q.y, q.z);
				if (j < 12 && i < n) {
					const k = j * (n + 1) + i;
					indices.push(k, k + n + 1, k + 1, k + 1, k + n + 1, k + n + 2);
				}
			}
		}
		const g = new BufferGeometry();
		g.setAttribute("position", new Float32BufferAttribute(vertices, 3));
		g.setIndex(indices);
		g.computeVertexNormals();
		return g;
	}, [curve, width]);
	useEffect(() => () => geometry.dispose(), [geometry]);
	return (
		<mesh geometry={geometry} castShadow>
			<meshStandardMaterial
				color={index % 4 === 0 ? "#313948" : hair}
				roughness={0.88}
				side={2}
			/>
		</mesh>
	);
}
function Head({ at, turn = -0.15 }: { at: Vec3; turn?: number }) {
	const locks = useMemo(
		() =>
			Array.from({ length: 42 }, (_, i) => {
				const latitude = ((i % 6) / 5) * 1.43,
					angle = Math.floor(i / 6) * 0.91 + latitude * 0.23;
				const x = Math.sin(latitude) * Math.cos(angle) * 0.168,
					z = 0.03 + Math.sin(latitude) * Math.sin(angle) * 0.158,
					y = 0.075 + Math.cos(latitude) * 0.157;
				const start: Vec3 = [x, y, z],
					end: Vec3 = [
						x + 0.05 * Math.cos(angle + 0.65),
						y - 0.018 - 0.028 * Math.sin(latitude),
						z + 0.035,
					];
				return {
					points: [start, [x + 0.025, y + 0.025, z + 0.015], end] as Vec3[],
					width: 0.031 + (i % 3) * 0.007,
				};
			}),
		[],
	);
	return (
		<group position={at} rotation={[0.08, turn, 0.015]}>
			<Ellipsoid at={[0, 0, 0]} scale={[0.168, 0.205, 0.177]} color={skin} />
			<Ellipsoid
				at={[0, -0.11, -0.036]}
				scale={[0.128, 0.103, 0.128]}
				color={skin}
			/>
			{/* 鼻梁、鼻尖、耳廓与下颌均有体积。侧后机位保留轮廓，不画平面五官。 */}
			<Ellipsoid
				at={[0, -0.025, -0.172]}
				scale={[0.033, 0.069, 0.04]}
				color={skin}
			/>
			<Ellipsoid
				at={[0, -0.062, -0.202]}
				scale={[0.035, 0.025, 0.032]}
				color="#e1b899"
			/>
			{[-1, 1].map((sign) => (
				<group key={sign}>
					<Ellipsoid
						at={[sign * 0.166, -0.028, 0.005]}
						scale={[0.028, 0.059, 0.038]}
						color={skin}
					/>
					<Ellipsoid
						at={[sign * 0.18, -0.03, -0.004]}
						scale={[0.009, 0.034, 0.018]}
						color="#bd917f"
					/>
					<Curve
						points={[
							[sign * 0.063, 0.017, -0.168],
							[sign * 0.089, 0.026, -0.157],
							[sign * 0.112, 0.019, -0.14],
						]}
						radius={0.008}
						color="#302b30"
					/>
				</group>
			))}
			<Curve
				points={[
					[-0.034, -0.118, -0.157],
					[0, -0.121, -0.169],
					[0.032, -0.117, -0.158],
				]}
				radius={0.003}
				color="#ad7c70"
			/>
			<mesh scale={[0.175, 0.211, 0.185]} castShadow>
				<sphereGeometry args={[1, 32, 20, 0, Math.PI, 0, Math.PI * 0.82]} />
				<meshStandardMaterial color={hair} roughness={1} />
			</mesh>
			<Ellipsoid
				at={[0, 0.075, 0.03]}
				scale={[0.179, 0.163, 0.166]}
				color={hair}
			/>
			{locks.map((lock, i) => (
				<HairLock key={i} {...lock} index={i} />
			))}
			{Array.from({ length: 10 }, (_, i) => {
				const x = (i - 4.5) * 0.032;
				return (
					<HairLock
						key={`fringe${i}`}
						index={i}
						width={0.032}
						points={[
							[x, 0.16, -0.07],
							[x - 0.03, 0.12, -0.18],
							[x - 0.035, 0.015 + Math.sin(i) * 0.025, -0.185],
						]}
					/>
				);
			})}
		</group>
	);
}
function Hand({
	at,
	standing,
	side,
}: {
	at: Vec3;
	standing: boolean;
	side: number;
}) {
	return (
		<group position={at} rotation={[standing ? 0.1 : -0.05, side * 0.12, 0]}>
			<Ellipsoid at={[0, 0, 0]} scale={[0.066, 0.031, 0.1]} color={skin} />
			{Array.from({ length: 4 }, (_, i) => {
				const x = (i - 1.5) * 0.028,
					len = 0.095 - Math.abs(i - 1.5) * 0.012;
				return (
					<Curve
						key={i}
						points={[
							[x, 0, -0.048],
							[x, -0.003, -0.09],
							[x, -0.022, -0.055 - len],
						]}
						radius={0.012}
						color={skin}
					/>
				);
			})}
			<Curve
				points={[
					[side * 0.052, 0, -0.005],
					[side * 0.081, -0.008, -0.039],
					[side * 0.084, -0.022, -0.07],
				]}
				radius={0.017}
				color={skin}
			/>
		</group>
	);
}
export function Character({ standing = false }: { standing?: boolean }) {
	const hip = standing ? 1.19 : 0.8;
	const shoulder = hip + 0.77;
	const z = standing ? -0.1 : 0.02;
	const shoulderZ = standing ? -0.06 : -0.12;
	return (
		<group
			position={standing ? [2, 12.18, -6.5] : [-0.6, 12.14, 0.2]}
			rotation={[0, standing ? -0.12 : 0, 0]}
		>
			<Loft
				rings={[
					[0, hip - 0.1, z, 0.24, 0.16],
					[0, hip + 0.03, z, 0.265, 0.18],
					[0, hip + 0.26, z - 0.03, 0.245, 0.16],
					[0, hip + 0.53, shoulderZ, 0.285, 0.19],
					[0, shoulder - 0.06, shoulderZ, 0.335, 0.17],
					[0, shoulder + 0.01, shoulderZ, 0.285, 0.145],
					[0, shoulder + 0.06, shoulderZ, 0.12, 0.1],
				]}
				color={cloth}
			/>
			{/* 松垂的兜帽和领口边缘，后背中缝、肩线、口袋和下摆分开建模。 */}
			<Loft
				rings={[
					[0, shoulder - 0.28, shoulderZ + 0.17, 0.035, 0.025],
					[0, shoulder - 0.21, shoulderZ + 0.18, 0.14, 0.05],
					[0, shoulder - 0.1, shoulderZ + 0.18, 0.215, 0.07],
					[0, shoulder + 0.01, shoulderZ + 0.14, 0.19, 0.05],
				]}
				color={lightCloth}
			/>
			<Curve
				points={[
					[-0.2, shoulder + 0.01, shoulderZ + 0.09],
					[-0.2, shoulder - 0.13, shoulderZ + 0.23],
					[0, shoulder - 0.23, shoulderZ + 0.25],
					[0.2, shoulder - 0.13, shoulderZ + 0.23],
					[0.2, shoulder + 0.01, shoulderZ + 0.09],
				]}
				radius={0.017}
				color={seam}
			/>
			<Curve
				points={[
					[0, hip + 0.04, z + 0.18],
					[0.01, hip + 0.35, z + 0.16],
					[0, shoulder - 0.19, shoulderZ + 0.17],
				]}
				radius={0.004}
				color="#26394f"
			/>
			<Curve
				points={[
					[-0.24, hip, z + 0.1],
					[0, hip - 0.014, z + 0.18],
					[0.24, hip, z + 0.1],
				]}
				radius={0.022}
				color="#2a3e55"
			/>
			<Curve
				points={[
					[-0.17, hip + 0.22, z - 0.16],
					[0, hip + 0.18, z - 0.18],
					[0.17, hip + 0.22, z - 0.16],
				]}
				radius={0.007}
				color={seam}
			/>
			<Ellipsoid
				at={[0, shoulder + 0.095, shoulderZ - 0.015]}
				scale={[0.076, 0.075, 0.076]}
				color={skin}
			/>
			<Head
				at={[0, shoulder + 0.32, shoulderZ - 0.035]}
				turn={standing ? 0.25 : -0.15}
			/>
			{[-1, 1].map((side) => {
				const a: Vec3 = [side * 0.255, shoulder - 0.07, shoulderZ];
				const elbow: Vec3 = standing
					? [side * 0.38, hip + 0.34, -0.52]
					: [side * 0.4, hip + 0.38, -0.53];
				const wrist: Vec3 = standing
					? [side * 0.33, 1.2, -1.13]
					: [side * 0.18, 1.15, -0.98];
				const knee: Vec3 = standing
					? [side * 0.145, 0.58, -0.015]
					: [side * 0.16, 0.65, -0.55];
				const ankle: Vec3 = [side * 0.15, 0.15, standing ? 0.015 : -0.54];
				return (
					<group key={side}>
						<BendTube
							points={[a, elbow, wrist]}
							radii={[0.112, 0.09, 0.057]}
							color={cloth}
							highlight={lightCloth}
						/>
						<Curve
							points={[
								[wrist[0] - 0.055, wrist[1], wrist[2]],
								[wrist[0], wrist[1] + 0.054, wrist[2]],
								[wrist[0] + 0.055, wrist[1], wrist[2]],
							]}
							radius={0.012}
							color="#283d54"
						/>
						<Hand
							at={[wrist[0], wrist[1] - 0.012, wrist[2] - 0.04]}
							standing={standing}
							side={side}
						/>
						<BendTube
							points={[[side * 0.14, hip - 0.04, z], knee, ankle]}
							radii={[0.13, 0.102, 0.068]}
							color={trousers}
						/>
						<Curve
							points={[
								[side * 0.22, hip - 0.03, z],
								[side * 0.23, knee[1], knee[2]],
								[side * 0.22, 0.19, ankle[2]],
							]}
							radius={0.004}
							color="#536173"
						/>
						<Beveled
							at={[ankle[0], 0.075, ankle[2] - 0.09]}
							size={[0.17, 0.105, 0.36]}
							color="#252d38"
							radius={0.035}
						/>
						<Beveled
							at={[ankle[0], 0.023, ankle[2] - 0.09]}
							size={[0.18, 0.025, 0.37]}
							color="#89908c"
							radius={0.008}
						/>
						{[0, 1, 2].map((i) => (
							<Curve
								key={i}
								points={[
									[ankle[0] - 0.044, 0.132, ankle[2] - 0.05 - i * 0.025],
									[ankle[0] + 0.044, 0.132, ankle[2] - 0.064 - i * 0.025],
								]}
								radius={0.004}
								color="#7f8b95"
							/>
						))}
					</group>
				);
			})}
		</group>
	);
}
