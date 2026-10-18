import {
	Component,
	useEffect,
	useRef,
	useState,
	type ComponentType,
	type ReactNode,
} from "react";
import { useReducedMotion } from "motion/react";
import { useI18n } from "../../i18n/LocaleProvider";
import { useTheme } from "../theme/ThemeProvider";
import { useDocumentProgress } from "./useDocumentProgress";
import type SceneCanvas from "./SceneCanvas.client";
import "./home3d.css";

class SceneBoundary extends Component<
	{ children: ReactNode; onFailure: () => void },
	{ failed: boolean }
> {
	state = { failed: false };
	static getDerivedStateFromError() {
		return { failed: true };
	}
	componentDidCatch() {
		this.props.onFailure();
	}
	render() {
		return this.state.failed ? null : this.props.children;
	}
}
export function HomeExperience() {
	const { text } = useI18n();
	const { mode, hue } = useTheme();
	const reduced = useReducedMotion();
	const root = useRef<HTMLElement>(null);
	const source = useDocumentProgress(root);
	const [Canvas, setCanvas] = useState<ComponentType<
		Parameters<typeof SceneCanvas>[0]
	> | null>(null);
	const [failed, setFailed] = useState(false);
	const [ready, setReady] = useState(false);
	const [dark, setDark] = useState(false);
	const label = useRef<HTMLSpanElement>(null),
		slider = useRef<HTMLInputElement>(null);
	useEffect(() => {
		const media = matchMedia("(prefers-color-scheme: dark)");
		const update = () =>
			setDark(mode === "dark" || (mode === "auto" && media.matches));
		update();
		media.addEventListener("change", update);
		return () => media.removeEventListener("change", update);
	}, [mode]);
	useEffect(() => {
		if (reduced === null || reduced) return;
		let active = true;
		const canvas = document.createElement("canvas");
		const context = canvas.getContext("webgl2");
		if (!context) {
			setFailed(true);
			return;
		}
		context.getExtension("WEBGL_lose_context")?.loseContext();
		import("./SceneCanvas.client")
			.then((module) => {
				if (active) {
					setCanvas(() => module.default);
					setReady(true);
				}
			})
			.catch(() => {
				if (active) setFailed(true);
			});
		return () => {
			active = false;
		};
	}, [reduced]);
	useEffect(
		() =>
			source.subscribe(() => {
				if (label.current)
					label.current.textContent =
						source.current >= 0.4 && source.current < 0.49
							? `T − ${Math.max(
									0,
									3 - Math.floor((source.current - 0.4) / 0.0225),
								)
									.toString()
									.padStart(2, "0")}`
							: source.current >= 0.97
								? text(
										"寻此苦旅，终抵群星。",
										"尋此苦旅，終抵群星。",
										"Per aspera ad astra.",
									)
								: "";
				if (slider.current) slider.current.value = String(source.current);
			}),
		[source, text],
	);
	const skip = () => {
		const el = document.getElementById("home-content");
		el?.scrollIntoView({ behavior: "instant", block: "start" });
		el?.focus({ preventScroll: true });
	};
	const compact = !!reduced || failed;
	return (
		<section
			ref={root}
			className={`home3d-story ${compact ? "home3d-compact" : ""}`}
			aria-label={text(
				"从工作室到群星",
				"從工作室到群星",
				"From the studio to the stars",
			)}
		>
			<div className="home3d-sticky">
				<div className="home3d-fallback">
					<p>Joey0609</p>
					<h1>
						Per aspera
						<br />
						ad astra.
					</h1>
					<p>
						{text(
							"寻此苦旅，终抵群星。",
							"尋此苦旅，終抵群星。",
							"Through hardships to the stars.",
						)}
					</p>
					<a href="#home-content">
						{text(
							"浏览项目与博客",
							"瀏覽專案與部落格",
							"Explore projects and writing",
						)}{" "}
						↓
					</a>
				</div>
				{ready && !compact && Canvas && (
					<SceneBoundary onFailure={() => setFailed(true)}>
						<Canvas
							source={source}
							dark={dark}
							hue={hue}
							onFailure={() => setFailed(true)}
						/>
					</SceneBoundary>
				)}
				{!compact && <span className="home3d-ending" ref={label} />}
				<button type="button" className="home3d-skip" onClick={skip}>
					{text("跳过 · 浏览内容", "跳過 · 瀏覽內容", "Skip · Explore")} ↓
				</button>
				{import.meta.env.DEV && !compact && (
					<label className="home3d-debug">
						{text("灰盒进度", "灰盒進度", "Blockout progress")}
						<input
							ref={slider}
							type="range"
							min="0"
							max="1"
							step=".001"
							defaultValue="0"
							onChange={(e) => {
								const el = root.current;
								if (el)
									window.scrollTo({
										top:
											window.scrollY +
											el.getBoundingClientRect().top +
											Number(e.target.value) *
												(el.offsetHeight - window.innerHeight + 80),
										behavior: "instant",
									});
							}}
						/>
					</label>
				)}
			</div>
		</section>
	);
}
