import { useLayoutEffect, useRef, type ReactNode } from "react";
import {
	BufferGeometry,
	Color,
	DoubleSide,
	Float32BufferAttribute,
	Group,
	Matrix4,
	Mesh,
	MeshStandardMaterial,
	MeshBasicMaterial,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
/** 静态模型按材质属性合批。保留曲面细节，不以低面数替代人物建模。 */
export function StaticBatch({ children }: { children: ReactNode }) {
	const source = useRef<Group>(null),
		result = useRef<Group>(null);
	useLayoutEffect(() => {
		const src = source.current!,
			out = result.current!;
		src.updateWorldMatrix(true, true);
		out.updateWorldMatrix(true, true);
		const inverse = new Matrix4().copy(out.matrixWorld).invert();
		const batches = new Map<
			string,
			{
				geometries: BufferGeometry[];
				material: MeshStandardMaterial | MeshBasicMaterial;
			}
		>();
		src.traverse((object) => {
			if (!(object instanceof Mesh) || Array.isArray(object.material)) return;
			const mat = object.material as MeshStandardMaterial | MeshBasicMaterial;
			const lit = mat instanceof MeshStandardMaterial ? mat : null;
			if (!mat.color) return;
			const key = [
				mat.type,
				mat.map?.uuid || "plain",
				lit?.roughness,
				lit?.emissive.getHex(),
				lit?.emissiveIntensity,
				mat.toneMapped,
			].join(":");
			if (!batches.has(key)) {
				const m = mat.clone();
				m.color.set(0xffffff);
				m.vertexColors = true;
				m.side = DoubleSide;
				batches.set(key, { geometries: [], material: m });
			}
			const g = object.geometry.index
				? object.geometry.toNonIndexed()
				: object.geometry.clone();
			g.applyMatrix4(
				new Matrix4().multiplyMatrices(inverse, object.matrixWorld),
			);
			const position = g.getAttribute("position"),
				existing = g.getAttribute("color"),
				colors = new Float32Array(position.count * 3),
				uv = g.getAttribute("uv");
			for (let i = 0; i < position.count; i++) {
				const c = existing
					? new Color(
							existing.getX(i),
							existing.getY(i),
							existing.getZ(i),
						).multiply(mat.color)
					: mat.color;
				colors.set([c.r, c.g, c.b], i * 3);
			}
			for (const name of Object.keys(g.attributes))
				if (!["position", "normal", "uv"].includes(name))
					g.deleteAttribute(name);
			if (!uv)
				g.setAttribute(
					"uv",
					new Float32BufferAttribute(new Float32Array(position.count * 2), 2),
				);
			if (!g.getAttribute("normal")) g.computeVertexNormals();
			g.setAttribute("color", new Float32BufferAttribute(colors, 3));
			batches.get(key)!.geometries.push(g);
		});
		batches.forEach(({ geometries, material }) => {
			const geometry = mergeGeometries(geometries);
			geometries.forEach((g) => g.dispose());
			if (!geometry) {
				material.dispose();
				return;
			}
			const mesh = new Mesh(geometry, material);
			mesh.castShadow = true;
			mesh.receiveShadow = true;
			out.add(mesh);
		});
		return () => {
			out.children.forEach((o) => {
				const mesh = o as Mesh;
				mesh.geometry.dispose();
				(mesh.material as MeshStandardMaterial | MeshBasicMaterial).dispose();
			});
			out.clear();
		};
	}, []);
	return (
		<group>
			<group ref={source} visible={false}>
				{children}
			</group>
			<group ref={result} />
		</group>
	);
}
