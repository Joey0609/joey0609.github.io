import { useEffect, useRef, type RefObject } from "react";
export type ProgressSource = {
	current: number;
	subscribe: (listener: () => void) => () => void;
};
export function useDocumentProgress(container: RefObject<HTMLElement | null>) {
	const source = useRef<(ProgressSource & { notify: () => void }) | null>(null);
	if (!source.current) {
		const listeners = new Set<() => void>();
		source.current = {
			current: 0,
			subscribe: (fn) => {
				listeners.add(fn);
				return () => {
					listeners.delete(fn);
				};
			},
			notify: () => listeners.forEach((fn) => fn()),
		};
	}
	useEffect(() => {
		const state = source.current!;
		let frame = 0;
		const measure = () => {
			frame = 0;
			const el = container.current;
			if (!el) return;
			const rect = el.getBoundingClientRect();
			const next = Math.max(
				0,
				Math.min(
					1,
					-rect.top / Math.max(1, el.offsetHeight - window.innerHeight + 80),
				),
			);
			if (next !== state.current) {
				state.current = next;
				if (!document.hidden) state.notify();
			}
		};
		const queue = () => {
			if (!frame) frame = requestAnimationFrame(measure);
		};
		const resize = () => {
			const el = container.current;
			if (el && state.current > 0 && state.current < 1) {
				window.scrollTo({
					top:
						window.scrollY +
						el.getBoundingClientRect().top +
						state.current * (el.offsetHeight - window.innerHeight + 80),
					behavior: "instant",
				});
			}
			queue();
		};
		const observer = new ResizeObserver(queue);
		if (container.current) observer.observe(container.current);
		window.addEventListener("scroll", queue, { passive: true });
		window.addEventListener("resize", resize);
		window.addEventListener("pageshow", queue);
		document.addEventListener("visibilitychange", queue);
		queue();
		return () => {
			cancelAnimationFrame(frame);
			observer.disconnect();
			window.removeEventListener("scroll", queue);
			window.removeEventListener("resize", resize);
			window.removeEventListener("pageshow", queue);
			document.removeEventListener("visibilitychange", queue);
		};
	}, [container]);
	return source.current;
}
