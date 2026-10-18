import { useEffect, useMemo } from "react";
import { BufferGeometry, Float32BufferAttribute } from "three";
import type { ThreeElements } from "@react-three/fiber";
import { type Vec3 } from "../timeline";
export const palette = {
	wood: "#976745",
	darkWood: "#614936",
	rock: "#637b86",
	grass: "#71918a",
	clothing: "#52677f",
	skin: "#f1ceaf",
	hair: "#253342",
	white: "#e6ded0",
	black: "#33414c",
};
export function Box({
	at,
	size,
	color,
	...props
}: { at: Vec3; size: Vec3; color: string } & Omit<
	ThreeElements["mesh"],
	"position" | "scale"
>) {
	return (
		<mesh position={at} {...props}>
			<boxGeometry args={size} />
			<meshStandardMaterial color={color} roughness={1} />
		</mesh>
	);
}
export { Terrain } from "./Landscape";
export { Studio } from "./Studio";
export { Character } from "./Character";
export { LaunchSite } from "./LaunchSite";
export function Cylinder({
	at,
	radius,
	height,
	color,
}: {
	at: Vec3;
	radius: number;
	height: number;
	color: string;
}) {
	return (
		<mesh position={at}>
			<cylinderGeometry args={[radius, radius, height, 24]} />
			<meshStandardMaterial color={color} roughness={0.95} />
		</mesh>
	);
}
/** 依据归档 starlink-payload：扁平本体与折叠太阳翼，不改成提前展开的双翼。 */
export function Satellite() {
	return (
		<group>
			<Box at={[0, 0, 0]} size={[0.38, 0.055, 0.24]} color="#d3c29e" />
			<Box at={[0, 0.035, 0]} size={[0.4, 0.015, 0.27]} color="#4c7190" />
		</group>
	);
}

export function Stars() {
	const geometry = useMemo(() => {
		const g = new BufferGeometry();
		g.setAttribute(
			"position",
			new Float32BufferAttribute(
				Array.from({ length: 180 }, (_, i) => {
					const index = Math.floor(i / 3);
					return i % 3 === 0
						? Math.sin(index * 23.1) * 400
						: i % 3 === 1
							? 200 + Math.cos(index * 7) * 180
							: -180 - Math.abs(Math.cos(index * 12)) * 200;
				}),
				3,
			),
		);
		return g;
	}, []);
	useEffect(() => () => geometry.dispose(), [geometry]);
	return (
		<points geometry={geometry}>
			<pointsMaterial
				color="#b9cedd"
				size={0.5}
				sizeAttenuation
				depthWrite={false}
			/>
		</points>
	);
}
