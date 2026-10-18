import { useEffect, useMemo } from "react";
import { DoubleSide } from "three";
import { studio, type Vec3 } from "../timeline";
import { woodTexture, codeTexture } from "../materials/surfaces";
import { Beveled, Curve, Ellipsoid, Rod } from "./forms";
import { StaticBatch } from "./StaticBatch";
import { StudioFoundation } from "./StudioFoundation";
const metal = "#363d43",
	darkWood = "#483a32";
function Plank({
	at,
	size,
	color = "#c1a17a",
	texture,
}: {
	at: Vec3;
	size: Vec3;
	color?: string;
	texture: ReturnType<typeof woodTexture>;
}) {
	return (
		<mesh position={at} castShadow receiveShadow>
			<boxGeometry args={size} />
			<meshStandardMaterial map={texture} color={color} roughness={0.94} />
		</mesh>
	);
}
function Plant({ at, scale = 1 }: { at: Vec3; scale?: number }) {
	return (
		<group position={at} scale={scale}>
			<mesh position={[0, 0.12, 0]} castShadow>
				<cylinderGeometry args={[0.16, 0.115, 0.24, 20]} />
				<meshStandardMaterial color="#b59a7b" roughness={1} />
			</mesh>
			<mesh position={[0, 0.245, 0]}>
				<cylinderGeometry args={[0.145, 0.145, 0.015, 20]} />
				<meshStandardMaterial color="#302c25" />
			</mesh>
			{Array.from({ length: 13 }, (_, i) => {
				const a = i * 2.399963,
					r = 0.14 + (i % 3) * 0.05;
				const end: Vec3 = [
					Math.sin(a) * r,
					0.35 + (i % 4) * 0.1,
					Math.cos(a) * r,
				];
				return (
					<group key={i}>
						<Curve
							points={[
								[0, 0.22, 0],
								[end[0] * 0.3, end[1] - 0.08, end[2] * 0.3],
								end,
							]}
							radius={0.006}
							color="#53634b"
						/>
						<Ellipsoid
							at={end}
							scale={[0.055, 0.14, 0.014]}
							rotation={[Math.cos(a) * 0.7, a, Math.sin(a) * 0.7]}
							color={i % 3 ? "#586f53" : "#788460"}
						/>
					</group>
				);
			})}
		</group>
	);
}
function Laptop() {
	const screen = useMemo(codeTexture, []);
	useEffect(() => () => screen.dispose(), [screen]);
	return (
		<group
			position={[-0.6, 1.22, -0.93]}
			scale={[0.5, 0.5, 0.5]}
			rotation={[0, -0.12, 0]}
		>
			<Beveled
				at={[0, 0, 0]}
				size={[1.4, 0.045, 0.88]}
				radius={0.018}
				color="#5f6870"
			/>
			<Beveled
				at={[0, 0.027, 0.21]}
				size={[0.4, 0.008, 0.22]}
				radius={0.008}
				color="#899196"
			/>
			<Rod
				a={[-0.59, 0.025, -0.4]}
				b={[0.59, 0.025, -0.4]}
				radius={0.025}
				color={metal}
			/>
			<group position={[0, 0.026, -0.41]} rotation={[-0.15, 0, 0]}>
				<Beveled
					at={[0, 0.46, 0]}
					size={[1.4, 0.92, 0.05]}
					color="#303944"
					radius={0.025}
				/>
				<mesh position={[0, 0.47, 0.032]}>
					<planeGeometry args={[1.28, 0.79]} />
					<meshStandardMaterial
						map={screen}
						emissive="#b4d5ed"
						emissiveMap={screen}
						emissiveIntensity={0.75}
						roughness={1}
					/>
				</mesh>
				<Ellipsoid
					at={[0, 0.887, 0.03]}
					scale={[0.008, 0.008, 0.005]}
					color="#8292a2"
				/>
			</group>
			{Array.from({ length: 65 }, (_, i) => {
				const row = Math.floor(i / 13),
					col = i % 13;
				return (
					<Beveled
						key={i}
						at={[(col - 6) * 0.096, 0.034, -0.27 + row * 0.075]}
						size={[0.081, 0.012, 0.058]}
						radius={0.006}
						color={i % 9 ? "#26313d" : "#526374"}
					/>
				);
			})}
		</group>
	);
}
function Lamp({ at }: { at: Vec3 }) {
	return (
		<group position={at}>
			<Beveled
				at={[0, 0.025, 0]}
				size={[0.38, 0.05, 0.25]}
				radius={0.04}
				color="#8c7658"
			/>
			<Rod
				a={[0, 0.04, 0]}
				b={[0, 0.56, -0.06]}
				radius={0.016}
				color="#a58a62"
			/>
			<mesh position={[0, 0.66, -0.06]}>
				<cylinderGeometry args={[0.125, 0.255, 0.27, 32, 1, true]} />
				<meshStandardMaterial
					color="#e3c78e"
					emissive="#dba557"
					emissiveIntensity={0.45}
					side={DoubleSide}
					roughness={1}
				/>
			</mesh>
			<mesh position={[0, 0.535, -0.06]} rotation={[Math.PI / 2, 0, 0]}>
				<circleGeometry args={[0.236, 32]} />
				<meshBasicMaterial color="#ffdb91" side={DoubleSide} />
			</mesh>
		</group>
	);
}
function Mug({ at }: { at: Vec3 }) {
	return (
		<group position={at} scale={0.7}>
			<mesh position={[0, 0.17, 0]}>
				<cylinderGeometry args={[0.106, 0.09, 0.32, 24, 1, true]} />
				<meshStandardMaterial
					color="#8f9b98"
					roughness={0.8}
					side={DoubleSide}
				/>
			</mesh>
			<mesh position={[0, 0.325, 0]} rotation={[-Math.PI / 2, 0, 0]}>
				<circleGeometry args={[0.095, 24]} />
				<meshStandardMaterial color="#382d28" />
			</mesh>
			<Curve
				points={[
					[0.09, 0.26, 0],
					[0.21, 0.24, 0],
					[0.22, 0.09, 0],
					[0.09, 0.08, 0],
				]}
				radius={0.018}
				color="#8f9b98"
			/>
		</group>
	);
}
function Chair() {
	return (
		<group position={[-0.6, 0, 0.64]}>
			<Beveled
				at={[0, 0.705, 0]}
				size={[0.85, 0.13, 0.8]}
				radius={0.065}
				color="#494843"
			/>
			<Beveled
				at={[0, 1.12, 0.36]}
				size={[0.83, 0.75, 0.115]}
				radius={0.045}
				color="#4f504b"
				rotation={[0.1, 0, 0]}
			/>
			{[-0.35, 0.35].flatMap((x) =>
				[-0.31, 0.31].map((z) => (
					<Rod
						key={`${x}${z}`}
						a={[x * 1.13, 0.06, z * 1.12]}
						b={[x, 0.69, z]}
						radius={0.032}
						color={darkWood}
					/>
				)),
			)}
			{[-0.4, 0.4].map((x) => (
				<group key={x}>
					<Rod
						a={[x, 0.7, 0.26]}
						b={[x, 1.04, 0.2]}
						radius={0.025}
						color={darkWood}
					/>
					<Beveled
						at={[x, 1.04, 0.01]}
						size={[0.075, 0.055, 0.56]}
						radius={0.018}
						color="#65513d"
					/>
				</group>
			))}
			<Curve
				points={[
					[-0.37, 1.36, 0.43],
					[0, 1.4, 0.43],
					[0.37, 1.36, 0.43],
				]}
				radius={0.012}
				color="#746d5f"
			/>
		</group>
	);
}
export function Studio() {
	const wood = useMemo(woodTexture, []);
	useEffect(() => () => wood.dispose(), [wood]);
	return (
		<group position={studio}>
			<StudioFoundation />
			<StaticBatch>
				{/* 同一木屋与露台。木板、屋檐与窗框有厚度，镜头从开放后侧退出。 */}
				{Array.from({ length: 39 }, (_, i) => (
					<Plank
						key={`floor${i}`}
						at={[0, 0.06, 3.8 - i * 0.305]}
						size={[8.8, 0.13, 0.29]}
						texture={wood}
						color={i % 3 ? "#bd9671" : "#a88360"}
					/>
				))}
				{[-4.35, 4.35].map((x) => (
					<Plank
						key={x}
						at={[x, -0.13, -2]}
						size={[0.18, 0.34, 12]}
						texture={wood}
						color="#7e6147"
					/>
				))}
				{Array.from({ length: 10 }, (_, i) => (
					<Plank
						key={`wall${i}`}
						at={[-4.38, 1.7 - i * 0.29, 0.5]}
						size={[0.14, 0.275, 6.8]}
						texture={wood}
						color="#695644"
					/>
				))}
				{[-4.25, 1.5].flatMap((x) =>
					[-3.7, 3.7].map((z) => (
						<Plank
							key={`post${x}${z}`}
							at={[x, 1.74, z]}
							size={[0.13, 3.48, 0.13]}
							texture={wood}
							color="#6f5940"
						/>
					)),
				)}
				{[-3.7, 0, 3.7].map((z) => (
					<Plank
						key={`beam${z}`}
						at={[-1.4, 3.46, z]}
						size={[6.4, 0.18, 0.14]}
						texture={wood}
						color="#73563d"
					/>
				))}
				{Array.from({ length: 11 }, (_, i) => (
					<Plank
						key={`roof${i}`}
						at={[-4.4 + i * 0.59, 3.62, 0]}
						size={[0.57, 0.14, 8.1]}
						texture={wood}
						color={i % 2 ? "#6b5845" : "#78604a"}
					/>
				))}
				<Plank
					at={[-1.4, 3.51, -4.02]}
					size={[6.6, 0.16, 0.2]}
					texture={wood}
					color="#443a32"
				/>
				{/* 窗框横竖格栅；视线开口不放不透明玻璃阻挡山海。 */}
				{[-3.7, -2.4, 0.2, 1.4].map((x) => (
					<Plank
						key={`window${x}`}
						at={[x, 2.0, -3.72]}
						size={[0.065, 2.9, 0.075]}
						texture={wood}
						color="#49433a"
					/>
				))}
				<Plank
					at={[-1.4, 1.1, -3.72]}
					size={[5.8, 0.075, 0.08]}
					texture={wood}
					color="#514839"
				/>
				<Plank
					at={[-1.4, 2.87, -3.72]}
					size={[5.8, 0.065, 0.08]}
					texture={wood}
					color="#514839"
				/>
				<Beveled
					at={[-0.8, 1.14, -1.3]}
					size={[3.6, 0.12, 1.55]}
					color="#a17b54"
					radius={0.035}
				/>
				{Array.from({ length: 6 }, (_, i) => (
					<Plank
						key={`deskgrain${i}`}
						at={[-0.8, 1.204, -1.95 + i * 0.25]}
						size={[3.51, 0.005, 0.244]}
						texture={wood}
						color="#c0a17b"
					/>
				))}
				{[-2.27, 0.67].flatMap((x) =>
					[-1.86, -0.73].map((z) => (
						<Rod
							key={`leg${x}${z}`}
							a={[x, 0.13, z]}
							b={[x, 1.1, z]}
							radius={0.038}
							color={darkWood}
						/>
					)),
				)}
				<Rod
					a={[-2.27, 0.32, -1.86]}
					b={[0.67, 0.32, -1.86]}
					radius={0.028}
					color={darkWood}
				/>
				<Laptop />
				<Chair />
				<Lamp at={[-2.05, 1.21, -1.66]} />
				{/* 桌面杯、杯把、书脊和翻页边缘。 */}
				<Mug at={[0.58, 1.21, -1.19]} />
				{[0, 1, 2].map((i) => (
					<group
						key={`book${i}`}
						position={[0.2 + i * 0.04, 1.25 + i * 0.07, -1.8]}
						rotation={[0, 0.1 - i * 0.06, 0]}
					>
						<Beveled
							at={[0, 0, 0]}
							size={[0.62, 0.065, 0.44]}
							radius={0.008}
							color={["#344b59", "#716d53", "#9d8e72"][i]}
						/>
						<Beveled
							at={[0, 0.005, 0.01]}
							size={[0.58, 0.04, 0.43]}
							radius={0.004}
							color="#c9c0a6"
						/>
					</group>
				))}
				{/* 书柜靠左墙，书、陶器与小植物在拉远时仍保留真实空间关系。 */}
				{[-2.5, -1.4, -0.3].map((z) => (
					<Plank
						key={`shelfrail${z}`}
						at={[-4.02, 1.6, z]}
						size={[0.08, 3.1, 0.08]}
						texture={wood}
						color="#65503b"
					/>
				))}
				{[0.35, 1, 1.65, 2.3, 2.95].map((y) => (
					<Plank
						key={`shelf${y}`}
						at={[-3.93, y, -1.4]}
						size={[0.62, 0.055, 2.5]}
						texture={wood}
						color="#a18661"
					/>
				))}
				{Array.from({ length: 24 }, (_, i) => (
					<Beveled
						key={`shelfbook${i}`}
						at={[
							-3.88,
							0.53 + Math.floor(i / 8) * 0.65,
							-2.4 + (i % 8) * 0.145,
						]}
						size={[0.4, 0.32 + (i % 3) * 0.07, 0.11]}
						radius={0.005}
						color={["#4d605b", "#b0946b", "#5a6b7e", "#947b69"][i % 4]}
					/>
				))}
				<Plant at={[-3.9, 2.98, -0.7]} scale={1.15} />
				<Plant at={[0.91, 1.21, -1.86]} scale={0.65} />
				<Plant at={[-3.5, 0.13, -3.13]} scale={2.2} />
				{/* 露台栏杆采用细杆、扶手和螺栓，不围成厚重实墙。 */}
				{[-4.2, -2.8, -1.4, 0, 1.4, 2.8, 4.2].map((x) => (
					<group key={`rail${x}`}>
						<Rod
							a={[x, 0.13, -7.8]}
							b={[x, 1.3, -7.8]}
							radius={0.024}
							color={metal}
						/>
						<Beveled
							at={[x, 0.14, -7.8]}
							size={[0.11, 0.035, 0.11]}
							radius={0.008}
							color="#79807a"
						/>
					</group>
				))}
				<Beveled
					at={[0, 1.31, -7.8]}
					size={[8.55, 0.075, 0.105]}
					radius={0.021}
					color="#7b684f"
				/>
				<Rod
					a={[-4.2, 0.47, -7.8]}
					b={[4.2, 0.47, -7.8]}
					radius={0.012}
					color="#5f696c"
				/>
				<Plant at={[-3.65, 0.13, -6.7]} scale={2.0} />
				<Plant at={[3.7, 0.13, -5.8]} scale={1.4} />
			</StaticBatch>
			<pointLight
				position={[-2.05, 1.77, -1.72]}
				color="#ffd195"
				intensity={12}
				distance={6}
				decay={2}
			/>
			<pointLight
				position={[-3.5, 2.3, -1]}
				color="#e9ae63"
				intensity={5}
				distance={5}
			/>
		</group>
	);
}
