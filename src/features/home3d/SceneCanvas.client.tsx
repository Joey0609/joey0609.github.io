import { useEffect } from "react";
import { PCFShadowMap } from "three";
import { Canvas, useThree } from "@react-three/fiber";
import { Scene } from "./Scene";
import type { ProgressSource } from "./useDocumentProgress";
function ContextGuard({ onFailure }: { onFailure: () => void }) {
	const gl = useThree((state) => state.gl);
	useEffect(() => {
		const lost = (event: Event) => {
			event.preventDefault();
			onFailure();
		};
		const el = gl.domElement;
		el.addEventListener("webglcontextlost", lost);
		return () => el.removeEventListener("webglcontextlost", lost);
	}, [gl, onFailure]);
	return null;
}
export default function SceneCanvas({
	source,
	dark,
	hue,
	onFailure,
}: {
	source: ProgressSource;
	dark: boolean;
	hue: number;
	onFailure: () => void;
}) {
	return (
		<Canvas
			frameloop="demand"
			shadows={{ type: PCFShadowMap }}
			dpr={[1, 1.25]}
			camera={{ near: 0.1, far: 1800, fov: 43 }}
			gl={{ antialias: true, alpha: false, powerPreference: "default" }}
			fallback={null}
			style={{ position: "absolute", inset: 0 }}
		>
			<ContextGuard onFailure={onFailure} />
			<Scene source={source} dark={dark} hue={hue} />
		</Canvas>
	);
}
