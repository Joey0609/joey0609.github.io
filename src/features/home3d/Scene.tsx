import { LandscapeDetails, DistantRidges, Ocean, Sky } from "./world/Landscape";
import {
	GroundExhaust,
	LaunchTower,
	LaunchStrongback,
} from "./world/LaunchSite";
import { StaticBatch } from "./world/StaticBatch";
import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import {
	Color,
	Fog,
	DirectionalLight,
	Group,
	Mesh,
	MeshBasicMaterial,
	MeshStandardMaterial,
	PerspectiveCamera,
	Vector2,
} from "three";
import type { ProgressSource } from "./useDocumentProgress";
import { sampleScene, launch, ramp, STUDIO_YAW } from "./timeline";
import {
	Box,
	Character,
	Cylinder,
	LaunchSite,
	palette,
	Satellite,
	Stars,
	Studio,
	Terrain,
} from "./world/World";

function fade(group: Group | null, opacity: number) {
	if (!group) return;
	group.visible = opacity > 0.001;
	group.traverse((o) => {
		if (o instanceof Mesh) {
			const material = o.material as MeshStandardMaterial;
			material.transparent = opacity < 1;
			material.opacity = opacity;
			material.depthWrite = opacity === 1;
		}
	});
}
export function Scene({
	source,
	dark,
	hue,
}: {
	source: ProgressSource;
	dark: boolean;
	hue: number;
}) {
	const { invalidate, scene } = useThree();
	const sky = useMemo(() => new Color(dark ? "#101e36" : "#c4d8db"), [dark]);
	const space = useMemo(() => new Color("#071225"), []);
	const nose = useMemo(
		() =>
			[
				[0.65, 7.2],
				[0.9, 7.4],
				[0.9, 8.1],
				[0.8, 8.5],
				[0.58, 8.85],
				[0.28, 9.15],
				[0.01, 9.3],
			].map(([r, y]) => new Vector2(r, y)),
		[],
	);
	const sun = useRef<DirectionalLight>(null);
	const seated = useRef<Group>(null),
		standing = useRef<Group>(null),
		rocket = useRef<Group>(null),
		first = useRef<Group>(null),
		tower = useRef<Group>(null),
		left = useRef<Group>(null),
		right = useRef<Group>(null),
		plume = useRef<Group>(null),
		upperPlume = useRef<Group>(null);
	const satellites = useRef<(Group | null)[]>([]),
		glow = useRef<(Mesh | null)[]>([]);
	useEffect(() => source.subscribe(invalidate), [source, invalidate]);
	useEffect(() => {
		const light = sun.current;
		if (!light) return;
		light.target.position.set(0, 12, 0);
		scene.add(light.target);
		return () => {
			scene.remove(light.target);
		};
	}, [scene]);
	useEffect(() => {
		scene.background = sky.clone();
		scene.fog = new Fog("#728397", 110, 550);
		invalidate();
	}, [sky, scene, invalidate]);
	useFrame(({ camera, size, gl }) => {
		const s = sampleScene(source.current, size);
		gl.shadowMap.enabled = s.p < 0.34;
		if (sun.current) sun.current.shadow.intensity = 1 - ramp(0.28, 0.34, s.p);
		if (scene.fog instanceof Fog) {
			const space = ramp(0.6, 0.8, s.p);
			scene.fog.near = 110 + space * 1000;
			scene.fog.far = 550 + space * 2000;
		}
		if (scene.background instanceof Color)
			scene.background.copy(sky).lerp(space, ramp(0.6, 0.9, s.p));
		camera.position.set(...s.position);
		camera.lookAt(...s.target);
		const c = camera as PerspectiveCamera;
		if (c.fov !== s.fov) {
			c.fov = s.fov;
			c.updateProjectionMatrix();
		}
		fade(seated.current, 1 - s.standing);
		fade(standing.current, s.standing);
		if (rocket.current)
			rocket.current.position.set(
				s.rocket[0] + 65 * ramp(0.85, 0.97, s.p),
				s.rocket[1] - 160 * ramp(0.85, 0.97, s.p),
				s.rocket[2],
			);
		if (first.current) {
			first.current.position.set(
				s.separation * -7,
				-s.separation * (22 + 80 * ramp(0.76, 0.92, s.p)),
				0,
			);
			first.current.rotation.z = s.separation * 0.3;
		}
		if (tower.current) tower.current.rotation.z = -s.tower;
		if (left.current) {
			left.current.position.x = -s.fairing * 10;
			left.current.position.y = -s.fairing * 5;
			left.current.rotation.z = s.fairing * 0.7;
		}
		if (right.current) {
			right.current.position.x = s.fairing * 10;
			right.current.position.y = -s.fairing * 5;
			right.current.rotation.z = -s.fairing * 0.7;
		}
		if (plume.current) {
			plume.current.visible = s.p >= 0.475 && s.p < 0.67;
			plume.current.scale.set(1, ramp(0.475, 0.51, s.p), 1);
		}
		if (upperPlume.current) {
			upperPlume.current.visible = s.p >= 0.705 && s.p < 0.79;
			upperPlume.current.scale.set(1, ramp(0.705, 0.725, s.p), 1);
		}
		satellites.current.forEach((g, i) => {
			if (!g) return;
			g.visible = s.p >= 0.73;
			const v = s.satellites[i];
			g.position.set(...v);
			g.rotation.set(i * 0.2, s.release * i * 0.3, 0);
			g.scale.setScalar(1 - s.starlight * 0.85);
		});
		glow.current.forEach((g, i) => {
			if (!g) return;
			g.visible = s.starlight > 0;
			g.position.set(...s.satellites[i]);
			g.scale.setScalar(0.12 + s.starlight * 0.3);
			(g.material as MeshBasicMaterial).opacity = s.starlight;
		});
		// 仅供开发工具读取真实绘制统计，不以 RAF 平均值代替性能验收。
		if (import.meta.env.DEV)
			Object.assign(gl.domElement.dataset, {
				calls: String(gl.info.render.calls),
				triangles: String(gl.info.render.triangles),
				progress: String(s.p),
			});
	});
	return (
		<>
			<ambientLight intensity={dark ? 0.55 : 0.85} color="#a9bdd8" />
			<hemisphereLight args={["#9caec5", "#463f3b", 0.65]} />
			<directionalLight
				position={[8, 20, 10]}
				intensity={1.2}
				color="#ecd5bb"
			/>
			<Sky source={source} dark={dark} />
			<directionalLight
				ref={sun}
				castShadow
				shadow-mapSize={[2048, 2048]}
				shadow-camera-left={-16}
				shadow-camera-right={16}
				shadow-camera-top={18}
				shadow-camera-bottom={-18}
				shadow-camera-near={0.1}
				shadow-camera-far={130}
				shadow-bias={-0.0002}
				shadow-normalBias={0.025}
				position={[24, 30, -30]}
				intensity={dark ? 2.2 : 2.6}
				color={dark ? "#f5c38f" : "#ffe3b4"}
			/>
			<Ocean />
			<DistantRidges />
			<Terrain />
			<LandscapeDetails />
			<group rotation={[0, STUDIO_YAW, 0]}>
				<Studio />
				<group ref={seated}>
					<StaticBatch>
						<Character />
					</StaticBatch>
				</group>
				<group ref={standing}>
					<StaticBatch>
						<Character standing />
					</StaticBatch>
				</group>
			</group>{" "}
			<LaunchSite />
			<GroundExhaust source={source} />
			<group position={[launch[0] - 3, launch[1], launch[2]]}>
				<LaunchTower />
			</group>
			<group position={[launch[0] + 1.85, launch[1], launch[2] - 2.5]}>
				<group ref={tower}>
					<LaunchStrongback />
				</group>
			</group>
			<group ref={rocket}>
				<group scale={[0.35, 1, 0.35]}>
					<group ref={first}>
						<Cylinder
							at={[0, 2.5, 0]}
							radius={0.65}
							height={5}
							color={palette.white}
						/>
						<Cylinder
							at={[0, -0.15, 0]}
							radius={0.4}
							height={0.3}
							color={palette.black}
						/>
						<Cylinder
							at={[0, 4.7, 0]}
							radius={0.67}
							height={0.6}
							color={palette.black}
						/>
						<group ref={plume} position={[0, -0.3, 0]}>
							<mesh position={[0, -2, 0]} rotation={[Math.PI, 0, 0]}>
								<coneGeometry args={[0.4, 4, 24]} />
								<meshBasicMaterial color="#ffd297" />
							</mesh>
						</group>
					</group>
					<Cylinder
						at={[0, 6.1, 0]}
						radius={0.64}
						height={2.2}
						color={palette.white}
					/>
					{/* 适配器保留在二级，卫星使用固定 ID 的独立世界对象。 */}
					<Cylinder
						at={[0, 7.4, 0]}
						radius={0.35}
						height={0.35}
						color={palette.black}
					/>
					<group ref={left}>
						<mesh rotation={[0, Math.PI, 0]}>
							<latheGeometry args={[nose, 32, 0, Math.PI]} />
							<meshStandardMaterial
								color={palette.white}
								roughness={1}
								side={2}
							/>
						</mesh>
					</group>
					<group ref={right}>
						<mesh>
							<latheGeometry args={[nose, 32, 0, Math.PI]} />
							<meshStandardMaterial
								color={palette.white}
								roughness={1}
								side={2}
							/>
						</mesh>
					</group>
					<mesh position={[0, 4.75, 0]}>
						<cylinderGeometry args={[0.24, 0.4, 0.5, 24]} />
						<meshStandardMaterial color={palette.black} roughness={1} />
					</mesh>
					<group ref={upperPlume} position={[0, 4.5, 0]}>
						<mesh position={[0, -1.5, 0]} rotation={[Math.PI, 0, 0]}>
							<coneGeometry args={[0.4, 3, 24]} />
							<meshBasicMaterial color="#ffd297" />
						</mesh>
					</group>
				</group>
			</group>
			{Array.from({ length: 12 }, (_, i) => (
				<group key={i}>
					<group
						ref={(g) => {
							satellites.current[i] = g;
						}}
					>
						<Satellite />
					</group>
					<mesh
						ref={(g) => {
							glow.current[i] = g;
						}}
					>
						<sphereGeometry args={[1, 8, 6]} />
						<meshBasicMaterial
							transparent
							opacity={0}
							depthWrite={false}
							color={new Color().setHSL(hue / 360, 0.2, 0.9)}
						/>
					</mesh>
				</group>
			))}
			<Stars />
		</>
	);
}
