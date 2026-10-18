import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import {
	BufferGeometry,
	Float32BufferAttribute,
	Group,
	SphereGeometry,
} from "three";
import { launch, ramp } from "../timeline";
import type { ProgressSource } from "../useDocumentProgress";
import { surfaceHeight } from "./geography";
import { Beveled, Curve, Rod } from "./forms";
import { StaticBatch } from "./StaticBatch";
import { FlameTrench } from "./FlameTrench";
import { PolygonSlab, Rail } from "./engineering";
const steel = "#777b78";
export { LaunchTower, LaunchStrongback } from "./LaunchTower";
function AccessRoad({ points }: { points: [number, number, number][] }) {
	const geometry = useMemo(() => {
		const p: number[] = [],
			ix: number[] = [];
		points.forEach(([x, y, z]) => {
			p.push(x - 0.55, y, z, x + 0.55, y, z);
		});
		for (let i = 0; i < points.length - 1; i++) {
			const k = i * 2;
			ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
		}
		const g = new BufferGeometry();
		g.setAttribute("position", new Float32BufferAttribute(p, 3));
		g.setIndex(ix);
		g.computeVertexNormals();
		return g;
	}, [points]);
	useEffect(() => () => geometry.dispose(), [geometry]);
	return (
		<mesh geometry={geometry}>
			<meshStandardMaterial color="#737c76" roughness={1} side={2} />
		</mesh>
	);
}
export function LaunchSite() {
	const access = useMemo(
		() =>
			Array.from({ length: 35 }, (_, i) => {
				const t = i / 34,
					x = 38 + 23 * t,
					z = -79 - 25 * t;
				return [
					x - launch[0],
					surfaceHeight(x, z) - launch[1] + 0.045,
					z - launch[2],
				] as [number, number, number];
			}),
		[],
	);
	return (
		<group position={launch}>
			<StaticBatch>
				{/* Polygonal ground apron wraps the opening; no plate bridges the exhaust throat. */}
				{[-1, 1].map((side) => (
					<group key={side}>
						<PolygonSlab
							outline={[
								[-4.7, side * 1.82],
								[3.9, side * 1.82],
								[4.9, side * 2.5],
								[4.3, side * 4.25],
								[-4.7, side * 4.25],
							]}
							top={0.045}
							depth={1.1}
							color="#92998b"
						/>
						<PolygonSlab
							outline={[
								[-4.6, side * 1.84],
								[3.8, side * 1.84],
								[4.75, side * 2.5],
								[4.16, side * 4.1],
								[-4.6, side * 4.1],
							]}
							top={0.075}
							depth={0.09}
							color="#b0b1a0"
						/>
						<Rail
							a={[-4.3, 0.12, side * 4.0]}
							b={[4.1, 0.12, side * 4.0]}
							height={0.38}
							spacing={0.6}
						/>
						<Curve
							points={[
								[-8, 0.14, side * 5],
								[-6, 0.14, side * 5],
								[-4, 0.15, side * 4.5],
								[-3, 0.14, side * 2.9],
							]}
							radius={0.1}
							color="#8f9e94"
						/>
					</group>
				))}
				<PolygonSlab
					outline={[
						[-4.7, -1.82],
						[-1.6, -1.82],
						[-1.6, 1.82],
						[-4.7, 1.82],
					]}
					top={0.075}
					depth={1.1}
					color="#a5ab9c"
				/>
				<FlameTrench />
				{/* Circular hold-down frame with bearing blocks, hydraulic cylinders and clamps. */}
				<mesh position={[0, 0.13, 0]} rotation={[Math.PI / 2, 0, 0]}>
					<torusGeometry args={[0.56, 0.065, 10, 48]} />
					<meshStandardMaterial color="#8f9384" roughness={0.75} />
				</mesh>
				{Array.from({ length: 8 }, (_, i) => {
					const a = (i * Math.PI) / 4,
						x = Math.cos(a),
						z = Math.sin(a);
					return (
						<group key={`mount${i}`}>
							<Rod
								a={[x * 0.88, -0.65, z * 0.88]}
								b={[x * 0.43, 0.14, z * 0.43]}
								radius={0.065}
								color="#6d7f80"
							/>
							<Beveled
								at={[x * 0.59, 0.18, z * 0.59]}
								size={[0.2, 0.16, 0.19]}
								radius={0.023}
								color="#a69e84"
							/>
							<Rod
								a={[x * 0.8, 0.15, z * 0.8]}
								b={[x * 0.28, 0.21, z * 0.28]}
								radius={0.033}
								color="#b6b7a5"
							/>
							<Rod
								a={[x * 0.63, 0.22, z * 0.63]}
								b={[x * 0.63, 0.27, z * 0.63]}
								radius={0.023}
								color="#4f6069"
							/>
						</group>
					);
				})}
				{[-1, 1].map((side) => (
					<group key={`equipment${side}`}>
						<Beveled
							at={[-7, 0.32, side * 5.8]}
							size={[1.8, 0.9, 1.3]}
							radius={0.06}
							color="#97a29d"
						/>
						<Beveled
							at={[-7, 0.82, side * 5.8]}
							size={[1.9, 0.13, 1.4]}
							radius={0.02}
							color="#606f75"
						/>
						<Rod
							a={[-5.7, 0, side * 5.7]}
							b={[-5.7, 11.5, side * 5.7]}
							radius={0.035}
							endRadius={0.012}
							color="#abb7ad"
						/>
						<Rod
							a={[-7, 0.2, side * 5.7]}
							b={[-5.7, 2.4, side * 5.7]}
							radius={0.018}
							color={steel}
						/>
					</group>
				))}
				<AccessRoad points={access} />
				{Array.from({ length: 8 }, (_, i) => (
					<group
						key={`tank${i}`}
						position={[-10 + (i % 4) * 1.3, 0.1, -5 - Math.floor(i / 4) * 1.5]}
					>
						<mesh position={[0, 0.55, 0]}>
							<cylinderGeometry args={[0.43, 0.43, 1.1, 16]} />
							<meshStandardMaterial color="#a8b1a8" roughness={0.6} />
						</mesh>
						<mesh position={[0, 1.1, 0]} scale={[0.43, 0.16, 0.43]}>
							<sphereGeometry args={[1, 12, 8]} />
							<meshStandardMaterial color="#a8b1a8" />
						</mesh>
					</group>
				))}
			</StaticBatch>
			<StaticBatch>
				{[-1, 1].map((side) => (
					<group key={side}>
						<mesh position={[-5.7, 11.5, side * 5.7]}>
							<sphereGeometry args={[0.065, 8, 6]} />
							<meshBasicMaterial color="#ff8971" toneMapped={false} />
						</mesh>
						{Array.from({ length: 10 }, (_, i) => (
							<mesh key={i} position={[-3.6 + i * 0.8, 0.1, side * 3.85]}>
								<boxGeometry args={[0.08, 0.04, 0.13]} />
								<meshBasicMaterial color="#ffe0a5" toneMapped={false} />
							</mesh>
						))}
					</group>
				))}
			</StaticBatch>
		</group>
	);
}
/** Seeded, scroll-driven exhaust follows the physical channel toward the sea. */
export function GroundExhaust({ source }: { source: ProgressSource }) {
	const ref = useRef<Group>(null);
	const clouds = useMemo(
		() =>
			Array.from({ length: 42 }, (_, i) => ({
				x: 0.4 + ((i * 0.6180339) % 1) * 17,
				y: -1.3 + ((i * 0.381966) % 1) * 0.8,
				z: Math.sin(i * 2.4) * (0.35 + (i % 14) * 0.12),
				size: 0.9 + ((i * 0.6180339) % 1) * 0.75,
				angle: i * 2.399963,
			})),
		[],
	);
	const cloudGeometry = useMemo(() => {
		const g = new SphereGeometry(1, 14, 10),
			p = g.getAttribute("position");
		for (let i = 0; i < p.count; i++) {
			const x = p.getX(i),
				y = p.getY(i),
				z = p.getZ(i);
			const r = 1 + 0.12 * Math.sin(x * 8 + y * 5) * Math.cos(z * 7 - y * 4);
			p.setXYZ(i, x * r, y * r * 0.85, z * r);
		}
		g.computeVertexNormals();
		return g;
	}, []);
	useEffect(() => () => cloudGeometry.dispose(), [cloudGeometry]);
	useFrame(() => {
		if (!ref.current) return;
		const p = source.current;
		const amount = ramp(0.473, 0.5, p) * (1 - ramp(0.53, 0.595, p));
		ref.current.visible = amount > 0.001;
		ref.current.children.forEach((g, i) => {
			const c = clouds[i];
			g.position.set(
				c.x * (0.35 + amount * 0.65),
				c.y + amount * (i % 3) * 0.35,
				c.z * amount,
			);
			g.scale.setScalar(c.size * amount);
		});
	});
	return (
		<group position={launch}>
			<group ref={ref}>
				{clouds.map((c, i) => (
					<mesh
						key={i}
						geometry={cloudGeometry}
						rotation={[c.angle, 0, c.angle * 0.3]}
					>
						<meshStandardMaterial
							color={i < 9 ? "#d8c7a6" : "#a9b7b8"}
							emissive={i < 9 ? "#b96e2a" : "#000000"}
							emissiveIntensity={i < 9 ? 0.4 : 0}
							roughness={1}
						/>
					</mesh>
				))}
			</group>
		</group>
	);
}
