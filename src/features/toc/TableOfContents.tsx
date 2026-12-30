import { motion } from "motion/react";
import { useOrbitMotion } from "../orbit/MotionPreference";
import { OrbitIcon } from "../orbit/OrbitIcon";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { siteConfig } from "@/config";
import type { Heading } from "../../lib/content-types";
import { useI18n } from "../../i18n/LocaleProvider";

type Props = { headings: Heading[] };
type Indicator = { top: number; height: number } | null;

function removeTrailingHash(text: string) {
	return text.endsWith("#") ? text.slice(0, -1) : text;
}

export function TableOfContents({ headings }: Props) {
	const { text } = useI18n();
	const { reduced: reduceMotion } = useOrbitMotion();
	const [expanded, setExpanded] = useState(false);
	const navRef = useRef<HTMLElement>(null);
	const linksRef = useRef<(HTMLAnchorElement | null)[]>([]);
	const frameRef = useRef<number | null>(null);
	const activeRef = useRef(0);
	const elementsRef = useRef<{ index: number; element: HTMLElement }[]>([]);
	const lastAutoScrollRef = useRef<number | null>(null);
	const [activeIndex, setActiveIndex] = useState(0);
	const [indicator, setIndicator] = useState<Indicator>(null);

	const visibleHeadings = useMemo(() => {
		if (!headings.length) return [];
		const minDepth = Math.min(...headings.map((heading) => heading.depth));
		const maxDepth = minDepth + siteConfig.toc.depth;
		return headings.filter((heading) => heading.depth < maxDepth);
	}, [headings]);

	const scheduleUpdate = useCallback(() => {
		if (frameRef.current !== null) return;
		frameRef.current = window.requestAnimationFrame(() => {
			frameRef.current = null;
			const available = elementsRef.current;
			if (!available.length) return;

			const activationLine = 120;
			let current = available[0].index;
			// 标题按正文顺序排列，二分定位避免每帧测量整篇长文。
			let low = 0;
			let high = available.length - 1;
			while (low <= high) {
				const middle = (low + high) >>> 1;
				if (available[middle].element.getBoundingClientRect().top <= activationLine) {
					current = available[middle].index;
					low = middle + 1;
				} else high = middle - 1;
			}
			if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2) {
				current = available[available.length - 1].index;
			}
			if (current !== activeRef.current) {
				activeRef.current = current;
				setActiveIndex(current);
			}

			const nav = navRef.current;
			const link = linksRef.current[current];
			if (!nav || !link || nav.getClientRects().length === 0) return;
			const navRect = nav.getBoundingClientRect();
			const linkRect = link.getBoundingClientRect();
			const next = { top: linkRect.top - navRect.top + nav.scrollTop, height: linkRect.height };
			setIndicator(previous => previous && Math.abs(previous.top - next.top) < .5 && Math.abs(previous.height - next.height) < .5 ? previous : next);

			if (lastAutoScrollRef.current !== current && (linkRect.top < navRect.top || linkRect.bottom > navRect.bottom)) {
				lastAutoScrollRef.current = current;
				const top = linkRect.top < navRect.top
					? linkRect.top - navRect.top + nav.scrollTop - 12
					: linkRect.bottom - navRect.bottom + nav.scrollTop + 12;
				nav.scrollTo({ top, behavior: reduceMotion ? "auto" : "smooth" });
			}
		});
	}, [reduceMotion]);

	useEffect(() => {
		if (!siteConfig.toc.enable || visibleHeadings.length === 0) return;
		lastAutoScrollRef.current = null;
		elementsRef.current = visibleHeadings.flatMap((heading, index) => {
			const element = document.getElementById(heading.slug);
			return element instanceof HTMLElement ? [{ index, element }] : [];
		});
		const elements: HTMLElement[] = [];
		const previousScrollMargins: string[] = [];
		for (const heading of visibleHeadings) {
			const element = document.getElementById(heading.slug);
			if (!(element instanceof HTMLElement)) continue;
			elements.push(element);
			previousScrollMargins.push(element.style.scrollMarginTop);
			element.style.scrollMarginTop = "6rem";
		}

		const observer = typeof IntersectionObserver !== "undefined"
			? new IntersectionObserver(scheduleUpdate, { rootMargin: "-120px 0px -65% 0px", threshold: 0 })
			: null;
		for (const element of elements) observer?.observe(element);
		window.addEventListener("scroll", scheduleUpdate, { passive: true });
		window.addEventListener("resize", scheduleUpdate, { passive: true });
		scheduleUpdate();

		return () => {
			elementsRef.current = [];
			observer?.disconnect();
			window.removeEventListener("scroll", scheduleUpdate);
			window.removeEventListener("resize", scheduleUpdate);
			if (frameRef.current !== null) {
				window.cancelAnimationFrame(frameRef.current);
				frameRef.current = null;
			}
			elements.forEach((element, index) => {
				element.style.scrollMarginTop = previousScrollMargins[index];
			});
		};
	}, [visibleHeadings, scheduleUpdate, expanded]);

	if (!siteConfig.toc.enable || visibleHeadings.length === 0) return null;

	return (
		<nav className="ui-toc orbit-glass" aria-label={text("目录", "目錄", "Table of contents")} ref={navRef}>
			<div className="ui-toc-label"><OrbitIcon name="list"/>{text("本页目录", "本頁目錄", "On this page")}</div>
			<button type="button" className="toc-toggle" aria-expanded={expanded} aria-controls="toc-contents" onClick={() => setExpanded(!expanded)}>
				<OrbitIcon name="list"/>{text("本页目录", "本頁目錄", "On this page")}<OrbitIcon name="down" size={17}/>
			</button>
			<div className="ui-toc-links" id="toc-contents">
				{indicator && (
					<motion.div
						className="ui-toc-active-indicator"
						aria-hidden="true"
						initial={false}
						animate={{ top: indicator.top, height: indicator.height }}
						transition={reduceMotion ? { duration: 0 } : { type: "spring" as const, stiffness: 380, damping: 32, mass: 0.75 }}
					/>
				)}
				{visibleHeadings.map((heading, index) => (
					<a
						className={`ui-toc-link${index === activeIndex ? " ui-toc-active" : ""}`}
						href={`#${encodeURIComponent(heading.slug)}`}
						onClick={() => setExpanded(false)}
						key={`${heading.slug}:${index}`}
						ref={(node) => { linksRef.current[index] = node; }}
						aria-current={index === activeIndex ? "location" : undefined}
						style={{ paddingInlineStart: `${Math.max(0, heading.depth - visibleHeadings[0].depth) * 0.9 + 0.5}rem` }}
					>
						<span className="ui-toc-link-text">{removeTrailingHash(heading.text)}</span>
					</a>
				))}
			</div>
		</nav>
	);
}
