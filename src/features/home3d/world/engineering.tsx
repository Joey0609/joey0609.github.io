import { useEffect, useMemo } from "react";
import {
	BufferGeometry,
	ExtrudeGeometry,
	Float32BufferAttribute,
	Quaternion,
	Shape,
	Vector3,
} from "three";
import type { Vec3 } from "../timeline";

/** Prismatic member with its long axis between endpoints (timber, channel or steel web). */
export function Beam({
	a,
	b,
	width = 0.08,
	depth = width,
	color = "#74828a",
}: {
	a: Vec3;
	b: Vec3;
	width?: number;
	depth?: number;
	color?: string;
}) {
	const start = new Vector3(...a),
		end = new Vector3(...b),
		direction = end.clone().sub(start);
	return (
		<mesh
			position={start.clone().add(end).multiplyScalar(0.5)}
			quaternion={new Quaternion().setFromUnitVectors(
				new Vector3(0, 1, 0),
				direction.clone().normalize(),
			)}
			castShadow
			receiveShadow
		>
			<boxGeometry args={[width, direction.length(), depth]} />
			<meshStandardMaterial color={color} roughness={0.86} />
		</mesh>
	);
}
export function IBeam({
	a,
	b,
	width = 0.16,
	depth = 0.14,
	color = "#6b7d87",
}: {
	a: Vec3;
	b: Vec3;
	width?: number;
	depth?: number;
	color?: string;
}) {
	const start = new Vector3(...a),
		end = new Vector3(...b),
		direction = end.clone().sub(start),
		length = direction.length();
	return (
		<group
			position={start.clone().add(end).multiplyScalar(0.5)}
			quaternion={new Quaternion().setFromUnitVectors(
				new Vector3(0, 1, 0),
				direction.clone().normalize(),
			)}
		>
			{[
				[-depth / 2, width, 0.018],
				[0, 0.022, depth],
				[depth / 2, width, 0.018],
			].map(([z, w, d], i) => (
				<mesh key={i} position={[0, 0, z]} castShadow>
					<boxGeometry args={[w, length, d]} />
					<meshStandardMaterial color={color} roughness={0.82} />
				</mesh>
			))}
		</group>
	);
}
export function PolygonSlab({
	outline,
	top,
	depth,
	color,
}: {
	outline: [number, number][];
	top: number;
	depth: number;
	color: string;
}) {
	const geometry = useMemo(() => {
		const shape = new Shape();
		outline.forEach(([x, z], i) =>
			i ? shape.lineTo(x, -z) : shape.moveTo(x, -z),
		);
		shape.closePath();
		const g = new ExtrudeGeometry(shape, {
			depth,
			bevelEnabled: true,
			bevelThickness: 0.025,
			bevelSize: 0.025,
			bevelSegments: 2,
			steps: 1,
		});
		g.rotateX(-Math.PI / 2);
		g.translate(0, top - depth, 0);
		return g;
	}, [outline, top, depth]);
	useEffect(() => () => geometry.dispose(), [geometry]);
	return (
		<mesh geometry={geometry} castShadow receiveShadow>
			<meshStandardMaterial color={color} roughness={0.95} />
		</mesh>
	);
}
export function SurfaceMesh({
	vertices,
	indices,
	colors,
	color = "#727b78",
}: {
	vertices: number[];
	indices: number[];
	colors?: number[];
	color?: string;
}) {
	const geometry = useMemo(() => {
		const g = new BufferGeometry();
		g.setAttribute("position", new Float32BufferAttribute(vertices, 3));
		if (colors) g.setAttribute("color", new Float32BufferAttribute(colors, 3));
		g.setIndex(indices);
		g.computeVertexNormals();
		return g;
	}, [vertices, indices, colors]);
	useEffect(() => () => geometry.dispose(), [geometry]);
	return (
		<mesh geometry={geometry} castShadow receiveShadow>
			<meshStandardMaterial
				color={color}
				vertexColors={!!colors}
				roughness={0.94}
				side={2}
			/>
		</mesh>
	);
}
export function Rail({
	a,
	b,
	height = 0.32,
	color = "#b6a77b",
	spacing = 0.42,
}: {
	a: Vec3;
	b: Vec3;
	height?: number;
	color?: string;
	spacing?: number;
}) {
	const n = Math.max(
		1,
		Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]) / spacing),
	);
	return (
		<group>
			{[height, height * 0.48].map((y) => (
				<Beam
					key={y}
					a={[a[0], a[1] + y, a[2]]}
					b={[b[0], b[1] + y, b[2]]}
					width={0.018}
					color={color}
				/>
			))}
			{Array.from({ length: n + 1 }, (_, i) => {
				const p = a.map((v, k) => v + ((b[k] - v) * i) / n) as Vec3;
				return (
					<Beam
						key={i}
						a={p}
						b={[p[0], p[1] + height, p[2]]}
						width={0.02}
						color={color}
					/>
				);
			})}
		</group>
	);
}
