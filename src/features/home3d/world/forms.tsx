import { useEffect, useMemo } from "react";
import {
	CatmullRomCurve3,
	Color,
	DoubleSide,
	ExtrudeGeometry,
	Float32BufferAttribute,
	BufferGeometry,
	Shape,
	Quaternion,
	Vector3,
} from "three";
import type { Vec3 } from "../timeline";

export function Ellipsoid({
	at,
	scale,
	color,
	rotation = [0, 0, 0],
	roughness = 1,
}: {
	at: Vec3;
	scale: Vec3;
	color: string;
	rotation?: Vec3;
	roughness?: number;
}) {
	return (
		<mesh
			position={at}
			scale={scale}
			rotation={rotation}
			castShadow
			receiveShadow
		>
			<sphereGeometry args={[1, 24, 18]} />
			<meshStandardMaterial color={color} roughness={roughness} />
		</mesh>
	);
}
export function Rod({
	a,
	b,
	radius,
	color,
	endRadius = radius,
}: {
	a: Vec3;
	b: Vec3;
	radius: number;
	color: string;
	endRadius?: number;
}) {
	const start = new Vector3(...a),
		end = new Vector3(...b),
		mid = start.clone().add(end).multiplyScalar(0.5);
	const quaternion = new Vector3(0, 1, 0);
	const direction = end.clone().sub(start);
	return (
		<mesh
			position={mid}
			quaternion={new Quaternion().setFromUnitVectors(
				quaternion,
				direction.clone().normalize(),
			)}
			castShadow
		>
			<cylinderGeometry args={[endRadius, radius, direction.length(), 12]} />
			<meshStandardMaterial color={color} roughness={0.9} />
		</mesh>
	);
}
export function Curve({
	points,
	radius,
	color,
}: {
	points: Vec3[];
	radius: number;
	color: string;
}) {
	const curve = useMemo(
		() => new CatmullRomCurve3(points.map((p) => new Vector3(...p))),
		[points],
	);
	return (
		<mesh castShadow>
			<tubeGeometry
				args={[curve, Math.max(12, points.length * 6), radius, 6, false]}
			/>
			<meshStandardMaterial color={color} roughness={1} />
		</mesh>
	);
}
export function Beveled({
	at,
	size,
	color,
	radius = 0.06,
	rotation = [0, 0, 0],
}: {
	at: Vec3;
	size: Vec3;
	color: string;
	radius?: number;
	rotation?: Vec3;
}) {
	const geometry = useMemo(() => {
		const [w, h, d] = size;
		const r = Math.min(radius, w * 0.22, h * 0.22, d * 0.22);
		const s = new Shape();
		const x = -w / 2,
			y = -h / 2;
		s.moveTo(x + r, y);
		s.lineTo(x + w - r, y);
		s.quadraticCurveTo(x + w, y, x + w, y + r);
		s.lineTo(x + w, y + h - r);
		s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
		s.lineTo(x + r, y + h);
		s.quadraticCurveTo(x, y + h, x, y + h - r);
		s.lineTo(x, y + r);
		s.quadraticCurveTo(x, y, x + r, y);
		const g = new ExtrudeGeometry(s, {
			depth: Math.max(0.001, d - 2 * r),
			bevelEnabled: true,
			bevelSize: r,
			bevelThickness: r,
			bevelSegments: 3,
			steps: 1,
			curveSegments: 5,
		});
		g.translate(0, 0, -(d - 2 * r) / 2);
		return g;
	}, [...size, radius]);
	useEffect(() => () => geometry.dispose(), [geometry]);
	return (
		<mesh
			position={at}
			rotation={rotation}
			geometry={geometry}
			castShadow
			receiveShadow
		>
			<meshStandardMaterial color={color} roughness={0.92} />
		</mesh>
	);
}
/** 环形截面曲面用于衣身和四肢；平滑法线，避免积木关节与球形玩具比例。 */
export function Loft({
	rings,
	color,
}: {
	rings: Array<[number, number, number, number, number]>;
	color: string;
}) {
	const geometry = useMemo(() => {
		const vertices: number[] = [],
			indices: number[] = [],
			colors: number[] = [];
		const n = 32;
		rings.forEach(([x, y, z, rx, rz], j) => {
			for (let i = 0; i <= n; i++) {
				const a = (i / n) * Math.PI * 2;
				const fold = 1 + 0.018 * Math.sin(a * 7 + j * 0.8);
				vertices.push(
					x + Math.cos(a) * rx * fold,
					y,
					z + Math.sin(a) * rz * fold,
				);
				const c = new Color(color).multiplyScalar(
					0.96 + 0.04 * Math.sin(a * 3 + j),
				);
				colors.push(c.r, c.g, c.b);
				if (j < rings.length - 1 && i < n) {
					const k = j * (n + 1) + i;
					indices.push(k, k + n + 1, k + 1, k + 1, k + n + 1, k + n + 2);
				}
			}
		});
		const g = new BufferGeometry();
		g.setAttribute("position", new Float32BufferAttribute(vertices, 3));
		g.setAttribute("color", new Float32BufferAttribute(colors, 3));
		g.setIndex(indices);
		g.computeVertexNormals();
		return g;
	}, [rings, color]);
	useEffect(() => () => geometry.dispose(), [geometry]);
	return (
		<mesh geometry={geometry} castShadow receiveShadow>
			<meshStandardMaterial vertexColors roughness={1} side={DoubleSide} />
		</mesh>
	);
}
