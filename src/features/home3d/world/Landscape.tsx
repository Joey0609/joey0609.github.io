import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import {
	BufferGeometry,
	Color,
	Float32BufferAttribute,
	InstancedMesh,
	Object3D,
	SphereGeometry,
	CylinderGeometry,
	Vector3,
	BackSide,
	ShaderMaterial,
	AdditiveBlending,
} from "three";
import { ramp, type Vec3 } from "../timeline";
import type { ProgressSource } from "../useDocumentProgress";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import {
	SEA_RADIUS,
	seaHeight,
	shoreX,
	surfaceHeight,
	launchSite,
} from "./geography";
export { surfaceHeight } from "./geography";
const noise = (n: number) => {
	const v = Math.sin(n * 127.1) * 43758.5453;
	return v - Math.floor(v);
};
type Placement = { at: Vec3; scale: Vec3; angle?: number; color: string };
function finish(p: number[], indices: number[], colors?: number[]) {
	const g = new BufferGeometry();
	g.setAttribute("position", new Float32BufferAttribute(p, 3));
	if (colors) g.setAttribute("color", new Float32BufferAttribute(colors, 3));
	g.setIndex(indices);
	g.computeVertexNormals();
	return g;
}
export function Terrain() {
	const geometry = useMemo(() => {
		const p: number[] = [],
			c: number[] = [],
			indices: number[] = [];
		const nx = 144,
			nz = 290;
		for (let j = 0; j <= nz; j++)
			for (let i = 0; i <= nx; i++) {
				const z = 38 - j,
					d = (i / nx) * 180,
					x = shoreX(z) - d;
				const y = surfaceHeight(x, z);
				p.push(x, y, z);
				const relief = y - seaHeight(x, z);
				const color = new Color(
					d < 1.3 ? "#5c737b" : relief > 9 ? "#293b4e" : "#253b49",
				);
				color.multiplyScalar(0.83 + 0.14 * noise(i * 23 + j * 41));
				c.push(color.r, color.g, color.b);
				if (j < nz && i < nx) {
					// Replace only the launch excavation with a fine local grid. Coarse terrain
					// triangles must not span the throat and pierce the refractory walls.
					const rowZ = 38 - (j + 1),
						a = shoreX(z) - (i / nx) * 180,
						b = shoreX(z) - ((i + 1) / nx) * 180,
						aa = shoreX(rowZ) - (i / nx) * 180,
						bb = shoreX(rowZ) - ((i + 1) / nx) * 180;
					if (
						Math.min(a, b, aa, bb) > launchSite.x - 3 &&
						Math.max(a, b, aa, bb) < launchSite.x + 20 &&
						Math.abs(z - launchSite.z) < 5.5 &&
						Math.abs(rowZ - launchSite.z) < 5.5
					)
						continue;
					const k = j * (nx + 1) + i;
					indices.push(k, k + nx + 1, k + 1, k + 1, k + nx + 1, k + nx + 2);
				}
			}
		const start = p.length / 3,
			px = 140,
			pz = 70;
		for (let j = 0; j <= pz; j++)
			for (let i = 0; i <= px; i++) {
				const x = launchSite.x - 4.5 + (i / px) * 26,
					z = launchSite.z - 6.5 + (j / pz) * 13;
				const y =
					x > shoreX(z)
						? Math.min(surfaceHeight(x, z), seaHeight(x, z) - 0.06)
						: surfaceHeight(x, z) + 0.003;
				p.push(x, y, z);
				const color = new Color("#253b49").multiplyScalar(
					0.9 + 0.04 * Math.sin(x * 0.9) * Math.cos(z),
				);
				c.push(color.r, color.g, color.b);
				if (j < pz && i < px) {
					const k = start + j * (px + 1) + i;
					indices.push(k, k + px + 1, k + 1, k + 1, k + px + 1, k + px + 2);
				}
			}
		return finish(p, indices, c);
	}, []);
	useEffect(() => () => geometry.dispose(), [geometry]);
	return (
		<mesh geometry={geometry} receiveShadow>
			<meshStandardMaterial vertexColors roughness={1} />
		</mesh>
	);
}
/** Beach, wet rock and narrow surf all follow the same shoreline as the terrain. */
function Shoreline() {
	const geometry = useMemo(() => {
		const p: number[] = [],
			c: number[] = [],
			ix: number[] = [];
		const offsets = [-0.32, 0, 0.4, 0.8];
		for (let j = 0; j <= 1140; j++)
			for (let i = 0; i < 4; i++) {
				const z = 35 - j * 0.25,
					x = shoreX(z) + offsets[i];
				p.push(x, seaHeight(x, z) + 0.025 + (i === 2 ? 0.018 : 0), z);
				const color = new Color(
					["#657477", "#9ba9a5", "#9eb6b7", "#365d6c"][i],
				).multiplyScalar(0.82 + 0.12 * Math.sin(j * 0.23));
				c.push(color.r, color.g, color.b);
				if (j < 1140 && i < 3) {
					const k = j * 4 + i;
					ix.push(k, k + 1, k + 4, k + 1, k + 5, k + 4);
				}
			}
		return finish(p, ix, c);
	}, []);
	useEffect(() => () => geometry.dispose(), [geometry]);
	return (
		<mesh geometry={geometry}>
			<meshBasicMaterial vertexColors toneMapped={false} />
		</mesh>
	);
}
function Instances({
	positions,
	kind,
}: {
	positions: Placement[];
	kind: "rock" | "tree" | "building" | "light" | "roof";
}) {
	const ref = useRef<InstancedMesh>(null);
	const geometry = useMemo(() => {
		if (kind === "tree") {
			const parts = [
				new CylinderGeometry(0.04, 0.075, 1.1, 6).translate(0, -0.65, 0),
				...[
					[0, 0.1, 0],
					[0.32, -0.05, 0.1],
					[-0.32, -0.05, -0.1],
					[0.04, 0.4, -0.08],
				].map(([x, y, z]) =>
					new SphereGeometry(1, 7, 5).scale(0.57, 0.53, 0.5).translate(x, y, z),
				),
			];
			const g = mergeGeometries(parts);
			parts.forEach((p) => p.dispose());
			return g;
		}
		if (kind !== "rock") return null;
		const g = new SphereGeometry(1, 12, 8),
			p = g.getAttribute("position");
		for (let i = 0; i < p.count; i++) {
			const x = p.getX(i),
				y = p.getY(i),
				z = p.getZ(i);
			const s = 1 + 0.16 * Math.sin(x * 5 + y * 8) * Math.cos(z * 6 - y * 3);
			p.setXYZ(i, x * s, y * s, z * s);
		}
		g.computeVertexNormals();
		return g;
	}, [kind]);
	useEffect(() => () => geometry?.dispose(), [geometry]);
	useLayoutEffect(() => {
		const o = new Object3D();
		positions.forEach((p, i) => {
			o.position.set(...p.at);
			o.scale.set(...p.scale);
			o.rotation.set(0, p.angle || 0, 0);
			o.updateMatrix();
			ref.current!.setMatrixAt(i, o.matrix);
			ref.current!.setColorAt(i, new Color(p.color));
		});
		ref.current!.instanceMatrix.needsUpdate = true;
		if (ref.current!.instanceColor)
			ref.current!.instanceColor.needsUpdate = true;
		ref.current!.computeBoundingSphere();
	}, [positions]);
	return (
		<instancedMesh
			ref={ref}
			args={[undefined, undefined, positions.length]}
			castShadow={kind === "rock"}
			receiveShadow
		>
			{geometry ? (
				<primitive object={geometry} attach="geometry" />
			) : kind === "roof" ? (
				<cylinderGeometry args={[0, 0.72, 1, 4, 1]} />
			) : (
				<boxGeometry args={[1, 1, 1]} />
			)}
			{kind === "light" ? (
				<meshBasicMaterial toneMapped={false} />
			) : (
				<meshStandardMaterial roughness={1} />
			)}
		</instancedMesh>
	);
}
function CityGlow({ positions }: { positions: Vec3[] }) {
	const geometry = useMemo(() => {
		const g = new BufferGeometry();
		g.setAttribute("position", new Float32BufferAttribute(positions.flat(), 3));
		return g;
	}, [positions]);
	useEffect(() => () => geometry.dispose(), [geometry]);
	return (
		<points geometry={geometry}>
			<shaderMaterial
				transparent
				depthWrite={false}
				blending={AdditiveBlending}
				vertexShader={`varying float fade; void main(){vec4 mv=modelViewMatrix*vec4(position,1.);fade=1.-smoothstep(160.,500.,-mv.z);gl_PointSize=clamp(105./max(1.,-mv.z),1.7,5.);gl_Position=projectionMatrix*mv;}`}
				fragmentShader={`varying float fade;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;float a=pow(1.-d,1.7)*.8*fade;gl_FragColor=vec4(1.,.57,.19,a);}`}
			/>
		</points>
	);
}
function CityRoads() {
	const geometry = useMemo(() => {
		const p: number[] = [],
			ix: number[] = [];
		const line = (points: Vec3[], width: number) => {
			const start = p.length / 3;
			points.forEach(([x, , z]) => {
				for (const side of [-1, 1]) {
					const xx = x + side * width;
					p.push(xx, surfaceHeight(xx, z) + 0.045, z);
				}
			});
			for (let j = 0; j < points.length - 1; j++) {
				const k = start + j * 2;
				ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
			}
		};
		for (const d of [2.1, 6.8, 12.8, 22])
			line(
				Array.from({ length: 305 }, (_, i) => {
					const z = -12 - i * 0.5;
					return [shoreX(z) - d + Math.sin(z * 0.15) * 0.3, 0, z] as Vec3;
				}),
				d === 2.1 ? 0.35 : 0.24,
			);
		for (let j = 0; j < 16; j++) {
			const z = -18 - j * 9;
			line(
				Array.from({ length: 42 }, (_, i) => {
					const x = shoreX(z) - 2 - i * 0.5,
						zz = z + Math.sin(i * 0.12) * 1.1;
					return [x, 0, zz] as Vec3;
				}),
				0.18,
			);
		}
		return finish(p, ix);
	}, []);
	useEffect(() => () => geometry.dispose(), [geometry]);
	return (
		<mesh geometry={geometry}>
			<meshStandardMaterial color="#47535b" roughness={1} />
		</mesh>
	);
}
export function LandscapeDetails() {
	const { buildings, roofs, windows, glows, trees, rocks } = useMemo(() => {
		const buildings: Placement[] = [],
			roofs: Placement[] = [],
			windows: Placement[] = [],
			glows: Vec3[] = [],
			trees: Placement[] = [],
			rocks: Placement[] = [];
		for (let i = 0; i < 2100; i++) {
			const z = -15 - noise(i + 9) * 153,
				d = 3.3 + noise(i + 78) * 25,
				x = shoreX(z) - d;
			if (
				Math.hypot(x - launchSite.x, z - launchSite.z) < 23 ||
				[6.8, 12.8, 22].some((r) => Math.abs(d - r) < 0.75)
			)
				continue;
			const w = 0.34 + noise(i + 321) * 0.55,
				depth = 0.34 + noise(i + 71) * 0.55;
			const h =
				0.22 +
				noise(i + 83) * 0.6 +
				(z < -63 && z > -84 ? noise(i + 33) * 1.3 : 0);
			const y = surfaceHeight(x, z),
				angle = 0.12 * Math.sin(z * 0.1),
				floors = Math.max(1, Math.floor(h / 0.2));
			buildings.push({
				at: [x, y + h / 2, z],
				scale: [w, h, depth],
				angle,
				color: ["#3b5364", "#576b72", "#304b60", "#757c76"][i % 4],
			});
			roofs.push({
				at: [x, y + h + 0.08, z],
				scale: [w, 0.16, depth],
				angle: Math.PI / 4 + angle,
				color: ["#485969", "#645e57", "#596c72"][i % 3],
			});
			// Individual windows on the two bay-facing facades, rather than a single roof dot.
			for (let f = 0; f < floors; f++)
				for (let col = 0; col < 3; col++) {
					if (noise(i * 97 + f * 7 + col) < 0.23) continue;
					const local = (col - 1) * w * 0.25,
						yy = y + 0.12 + f * 0.2;
					windows.push({
						at: [x + local, yy, z + depth * 0.51],
						scale: [w * 0.14, 0.065, 0.022],
						color: i % 9 === 0 ? "#b9d7e2" : "#ffd18c",
					});
					windows.push({
						at: [x + w * 0.51, yy, z + (col - 1) * depth * 0.25],
						scale: [0.022, 0.065, depth * 0.14],
						color: "#f6bc70",
					});
				}
			glows.push([x + w * 0.52, y + h * 0.6, z + depth * 0.52]);
		}
		for (const d of [1.6, 6.3, 12.3, 21.5])
			for (let j = 0; j < 300; j++) {
				const z = -13 - j * 0.5,
					x = shoreX(z) - d + Math.sin(z * 0.15) * 0.3;
				if (Math.hypot(x - launchSite.x, z - launchSite.z) < 20) continue;
				glows.push([x, surfaceHeight(x, z) + 0.16, z]);
				windows.push({
					at: [x, surfaceHeight(x, z) + 0.13, z],
					scale: [0.055, 0.045, 0.065],
					color: j % 3 ? "#ffd494" : "#ffe8b2",
				});
			}
		for (let i = 0; i < 300; i++) {
			const z = 14 - noise(i + 172) * 182,
				x = shoreX(z) - 26 - noise(i + 33) * 65,
				h = 0.65 + noise(i + 2) * 1.1;
			if (Math.hypot(x, z) < 9) continue;
			trees.push({
				at: [x, surfaceHeight(x, z) + h * 0.65, z],
				scale: [h * 0.6, h, h * 0.6],
				angle: i,
				color: ["#263f49", "#304c50", "#3c5559"][i % 3],
			});
		}
		for (let i = 0; i < 140; i++) {
			const near = i < 28,
				a = i * 2.399963,
				z = near
					? -2 + Math.sin(a) * (5 + (i % 4) * 0.7)
					: 24 - (i - 28) * 1.65;
			const x = near
				? Math.cos(a) * (4 + (i % 5) * 0.7)
				: shoreX(z) - 0.4 - noise(i) * 1.2;
			const size = near ? 1.4 + (i % 3) * 0.4 : 0.4 + noise(i + 72) * 0.8;
			rocks.push({
				at: [
					x,
					near
						? Math.min(10.2, surfaceHeight(x, z)) - 0.4
						: surfaceHeight(x, z) - 0.1,
					z,
				],
				scale: [size, size * 0.75, size * 0.8],
				angle: a,
				color: ["#415663", "#607279", "#78817d"][i % 3],
			});
		}
		return { buildings, roofs, windows, glows, trees, rocks };
	}, []);
	return (
		<>
			<Shoreline />
			<CityRoads />
			<Instances positions={rocks} kind="rock" />
			<Instances positions={trees} kind="tree" />
			<Instances positions={buildings} kind="building" />
			<Instances positions={roofs} kind="roof" />
			<Instances positions={windows} kind="light" />
			<CityGlow positions={glows} />
		</>
	);
}
export function Sky({
	source,
	dark,
}: {
	source: ProgressSource;
	dark: boolean;
}) {
	const ref = useRef<ShaderMaterial>(null);
	const uniforms = useMemo(
		() => ({
			space: { value: 0 },
			top: { value: new Color(dark ? "#203756" : "#5f789b") },
			horizon: { value: new Color(dark ? "#b98586" : "#d8a394") },
			sunDir: { value: new Vector3(0.8, -0.13, -1).normalize() },
		}),
		[dark],
	);
	useFrame(() => {
		if (ref.current)
			ref.current.uniforms.space.value = ramp(0.59, 0.9, source.current);
	});
	return (
		<mesh renderOrder={-10} frustumCulled={false}>
			<sphereGeometry args={[1050, 40, 24]} />
			<shaderMaterial
				ref={ref}
				side={BackSide}
				depthWrite={false}
				uniforms={uniforms}
				vertexShader={`varying vec3 vDir;void main(){vDir=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`}
				fragmentShader={`varying vec3 vDir;uniform float space;uniform vec3 top;uniform vec3 horizon;uniform vec3 sunDir;
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float noise(vec2 p){vec2 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(a),hash(a+vec2(1,0)),f.x),mix(hash(a+vec2(0,1)),hash(a+vec2(1,1)),f.x),f.y);}
 void main(){vec3 dir=normalize(vDir);float h=max(0.,dir.y);vec3 c=mix(horizon,top,smoothstep(-.02,.105,dir.y));c=mix(c,vec3(.2,.34,.43),(1.-smoothstep(-.22,-.07,dir.y)));float sun=dot(dir,sunDir);c+=vec3(1.,.56,.22)*pow(max(0.,sun),350.)*.3;c+=vec3(1.,.84,.54)*smoothstep(.9999,.99996,sun)*2.;vec2 uv=dir.xz/max(.07,dir.y+.16);float n=noise(uv*3.5)*.6+noise(uv*8.)*.25+noise(uv*19.)*.15;float cloud=smoothstep(.52,.72,n)*smoothstep(.02,.08,h)*(1.-smoothstep(.18,.4,h));c=mix(c,vec3(.63,.49,.52),cloud*.55);c=mix(c,vec3(.012,.025,.055),space);gl_FragColor=vec4(c,1.);}`}
			/>
		</mesh>
	);
}

/** Remote low coastal ridges leave the right-hand sea and bay open. */
export function DistantRidges() {
	const geometries = useMemo(
		() =>
			Array.from({ length: 3 }, (_, layer) => {
				const p: number[] = [],
					ix: number[] = [];
				const nx = 140,
					nz = 24;
				for (let j = 0; j <= nz; j++)
					for (let i = 0; i <= nx; i++) {
						const x = -210 + (i / nx) * 230,
							z = -184 - layer * 40 + (j / nz - 0.5) * 37;
						const base = seaHeight(x, z),
							ridge = Math.sin((j / nz) * Math.PI) ** 1.6;
						const h =
							10 +
							4 * Math.sin(x * 0.074 + layer) +
							2 * Math.sin(x * 0.17 + layer * 3) +
							Math.cos(x * 0.31);
						p.push(
							x,
							base + ridge * h * Math.sin((i / nx) * Math.PI) ** 0.6,
							z,
						);
						if (j < nz && i < nx) {
							const k = j * (nx + 1) + i;
							ix.push(k, k + nx + 1, k + 1, k + 1, k + nx + 1, k + nx + 2);
						}
					}
				return finish(p, ix);
			}),
		[],
	);
	useEffect(() => () => geometries.forEach((g) => g.dispose()), [geometries]);
	return (
		<>
			{geometries.map((g, i) => (
				<mesh key={i} geometry={g}>
					<meshStandardMaterial
						color={["#3e586e", "#536c85", "#74839b"][i]}
						roughness={1}
					/>
				</mesh>
			))}
		</>
	);
}
export function Ocean() {
	return (
		<mesh position={[0, -SEA_RADIUS, 0]}>
			<sphereGeometry args={[SEA_RADIUS, 256, 160]} />
			<shaderMaterial
				vertexShader={`varying vec3 vWorld;varying vec3 vNormal;void main(){vec4 w=modelMatrix*vec4(position,1.);vWorld=w.xyz;vNormal=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`}
				fragmentShader={`varying vec3 vWorld;varying vec3 vNormal;void main(){vec3 n=normalize(vNormal);vec3 view=normalize(cameraPosition-vWorld);float f=pow(1.-max(0.,dot(n,view)),3.);vec3 color=mix(vec3(.045,.13,.20),vec3(.22,.34,.46),f);vec3 sun=normalize(vec3(.8,.055,-1.));float reflection=pow(max(0.,dot(reflect(-sun,n),view)),48.);float phase=vWorld.z*8.+sin(vWorld.x*1.2);float fw=fwidth(phase);float streak=.4+.6*sin(phase)/(1.+fw*fw);color+=vec3(.86,.48,.21)*reflection*streak;float micro=vWorld.x*8.+vWorld.z*13.;float wave=sin(micro)*.004/(1.+pow(fwidth(micro),2.));color+=wave;gl_FragColor=vec4(color,1.);}`}
			/>
		</mesh>
	);
}
