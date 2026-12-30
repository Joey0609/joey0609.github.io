import { useEffect, useRef } from "react";
import type PhotoSwipeLightbox from "photoswipe/lightbox";

import type { ImageAsset } from "../../lib/content-types";
import { useI18n } from "../../i18n/LocaleProvider";
import { useOrbitMotion } from "../orbit/MotionPreference";

type MarkdownProps = {
	html: string;
	cover?: ImageAsset;
	coverAlt?: string;
  indexForSearch?: boolean;
};

const IMAGE_SELECTOR = ".custom-md img, #post-cover img";

function formatCompact(value: number): string {
	return new Intl.NumberFormat("en-US", {
		notation: "compact",
		maximumFractionDigits: 1,
	}).format(value).replaceAll("\u202f", "");
}

function getHashHeading(root: HTMLElement): HTMLElement | null {
	if (!window.location.hash) return null;
	let id = window.location.hash.slice(1);
	try {
		id = decodeURIComponent(id);
	} catch {
		// Keep the literal hash when it contains malformed percent encoding.
	}
	return Array.from(root.querySelectorAll<HTMLElement>("[id]")).find(
		(element) => element.id === id,
	) ?? null;
}

export function Markdown({ html, cover, coverAlt, indexForSearch = true }: MarkdownProps) {
	const { text: localize, locale } = useI18n();
	const { reduced: reduceMotion } = useOrbitMotion();
	const resolvedCoverAlt = coverAlt ?? localize("文章封面", "文章封面", "Article cover");
	const rootRef = useRef<HTMLElement>(null);
	const liveRef = useRef<HTMLSpanElement>(null);

	useEffect(() => {
		const root = rootRef.current;
		if (!root) return;

		let disposed = false;
		let lightbox: PhotoSwipeLightbox | null = null;
		let lightboxPromise: Promise<PhotoSwipeLightbox | null> | null = null;
		let focusedImage: HTMLImageElement | null = null;
		let headingTarget: HTMLElement | null = null;
		let userMoved = false;
		let alignFrame: number | null = null;
		const copyTimers = new Map<HTMLElement, ReturnType<typeof setTimeout>>();
		const imageAttributes = new Map<HTMLImageElement, { tabIndex: string | null; role: string | null; label: string | null }>();
		const controllers: AbortController[] = [];

		const reportCopyStatus = (message: string) => {
			if (liveRef.current) liveRef.current.textContent = message;
		};

		const copyCode = async (event: MouseEvent) => {
			const target = event.target instanceof Element ? event.target : event.target instanceof Node ? event.target.parentElement : null;
			const button = target?.closest<HTMLElement>(".copy-btn");
			if (!button || !root.contains(button)) return;

			const codeElement = button.closest("pre")?.querySelector("code");
			const codeLines = Array.from(codeElement?.querySelectorAll<HTMLElement>(".code:not(summary *)") ?? []);
			const text = codeLines.length > 0
				? codeLines.map((line) => line.textContent === "\n" ? "" : line.textContent ?? "").join("\n")
				: codeElement?.textContent ?? "";

			try {
				if (!navigator.clipboard?.writeText) throw new Error("Clipboard access is unavailable.");
				await navigator.clipboard.writeText(text);
				if (disposed) return;
				const previousTimer = copyTimers.get(button);
				if (previousTimer) clearTimeout(previousTimer);
				button.classList.add("success");
				reportCopyStatus(localize("代码已复制到剪贴板。", "程式碼已複製到剪貼簿。", "Code copied to clipboard."));
				const timer = setTimeout(() => {
					button.classList.remove("success");
					copyTimers.delete(button);
				}, 1000);
				copyTimers.set(button, timer);
			} catch {
				if (disposed) return;
				reportCopyStatus(localize("无法复制代码，请手动选择并复制。", "無法複製程式碼，請手動選取並複製。", "Could not copy code. Please select and copy it manually."));
			}
		};

		const getLightbox = () => {
			if (!lightboxPromise) {
				lightboxPromise = Promise.all([
					import("photoswipe/lightbox"),
					import("photoswipe"),
				]).then(([lightboxModule, photoSwipeModule]) => {
					if (disposed) return null;
					const instance = new lightboxModule.default({
						gallery: root,
						children: IMAGE_SELECTOR,
						pswpModule: () => Promise.resolve(photoSwipeModule),
						showHideAnimationType: reduceMotion ? "none" : "zoom",
						showAnimationDuration: reduceMotion ? 0 : 333,
						hideAnimationDuration: reduceMotion ? 0 : 333,
						zoomAnimationDuration: reduceMotion ? 0 : 333,
						wheelToZoom: true,
            closeTitle: localize("关闭", "關閉", "Close"),
            zoomTitle: localize("缩放", "縮放", "Zoom"),
            errorMsg: localize("图片加载失败。", "圖片載入失敗。", "The image could not be loaded."),
						arrowPrev: false,
						arrowNext: false,
						imageClickAction: "close",
						tapAction: "close",
						doubleTapAction: "zoom",
						padding: { top: 20, bottom: 20, left: 20, right: 20 },
					});
					instance.addFilter("domItemData", (itemData, element) => {
						if (element instanceof HTMLImageElement) {
							itemData.src = element.dataset.originalSrc || element.currentSrc || element.src;
							itemData.msrc = element.currentSrc || element.src;
							itemData.w = element.naturalWidth || element.width || window.innerWidth;
							itemData.h = element.naturalHeight || element.height || window.innerHeight;
						}
						return itemData;
					});
					instance.on("close", () => focusedImage?.focus());
					instance.init();
					lightbox = instance;
					return instance;
				});
			}
			return lightboxPromise;
		};

		const openImage = async (image: HTMLImageElement) => {
			focusedImage = image;
			const instance = await getLightbox();
			if (disposed || !instance) return;
			const images = Array.from(root.querySelectorAll<HTMLImageElement>(IMAGE_SELECTOR));
			const index = images.indexOf(image);
			if (index >= 0) instance.loadAndOpen(index);
		};

		const handleImageClick = (event: MouseEvent) => {
			const target = event.target instanceof Element ? event.target : null;
			const image = target?.closest<HTMLImageElement>(IMAGE_SELECTOR);
			if (!image || !root.contains(image)) return;
			event.preventDefault();
			event.stopImmediatePropagation();
			void openImage(image).catch(() => {
				if (!disposed) reportCopyStatus(localize("图片预览暂不可用。", "圖片預覽暫時無法使用。", "Image preview is unavailable."));
			});
		};

		const handleImageKeyDown = (event: KeyboardEvent) => {
			if (event.key !== "Enter" && event.key !== " ") return;
			const target = event.target instanceof Element ? event.target : null;
			const image = target?.closest<HTMLImageElement>(IMAGE_SELECTOR);
			if (!image || !root.contains(image)) return;
			event.preventDefault();
			void openImage(image).catch(() => {
				if (!disposed) reportCopyStatus(localize("图片预览暂不可用。", "圖片預覽暫時無法使用。", "Image preview is unavailable."));
			});
		};

		const markUserMovement = (event: Event) => {
			if (event.type === "keydown") {
				const key = (event as KeyboardEvent).key;
				if (!["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "].includes(key)) return;
			}
			userMoved = true;
		};

		const alignToHash = () => {
			if (userMoved) return;
			headingTarget = getHashHeading(root);
			if (!headingTarget) return;
			const margin = Number.parseFloat(getComputedStyle(headingTarget).scrollMarginTop) || 0;
			window.scrollTo({
				top: Math.max(0, headingTarget.getBoundingClientRect().top + window.scrollY - margin),
				behavior: "auto",
			});
		};
		const handleHashChange = () => {
			userMoved = false;
			scheduleHashAlignment();
		};
		const scheduleHashAlignment = () => {
			if (alignFrame !== null) cancelAnimationFrame(alignFrame);
			alignFrame = requestAnimationFrame(() => {
				alignFrame = null;
				alignToHash();
			});
		};

		const alignAfterImageLoad = (event: Event) => {
			if (event.target instanceof HTMLImageElement && headingTarget && !userMoved) {
				scheduleHashAlignment();
			}
		};

		for (const button of root.querySelectorAll<HTMLButtonElement>(".copy-btn")) {
      button.setAttribute("aria-label", localize("复制代码", "複製程式碼", "Copy code"));
    }
    const imageSelector = IMAGE_SELECTOR;
		const images = Array.from(root.querySelectorAll<HTMLImageElement>(imageSelector));
		for (const image of images) {
			imageAttributes.set(image, {
				tabIndex: image.getAttribute("tabindex"),
				role: image.getAttribute("role"),
				label: image.getAttribute("aria-label"),
			});
			if (!image.hasAttribute("tabindex")) image.tabIndex = 0;
			if (!image.hasAttribute("role")) image.setAttribute("role", "button");
			if (!image.hasAttribute("aria-label")) image.setAttribute("aria-label", `${localize("打开图片预览：", "開啟圖片預覽：", "Open image preview: ")}${image.alt || localize("文章图片", "文章圖片", "article image")}`);
		}

		root.addEventListener("click", copyCode);
		root.addEventListener("click", handleImageClick);
		root.addEventListener("keydown", handleImageKeyDown);
		root.addEventListener("load", alignAfterImageLoad, true);
		window.addEventListener("hashchange", handleHashChange);
		window.addEventListener("wheel", markUserMovement, { passive: true });
		window.addEventListener("touchstart", markUserMovement, { passive: true });
		window.addEventListener("pointerdown", markUserMovement, { passive: true });
		window.addEventListener("keydown", markUserMovement);
		scheduleHashAlignment();
		void document.fonts?.ready.then(() => { if (!disposed) scheduleHashAlignment(); });

		const cards = root.querySelectorAll<HTMLAnchorElement>("a[data-github-repo]");
		for (const card of cards) {
			const repo = card.dataset.githubRepo?.trim();
			if (!repo || !/^[^/\s]+\/[^/\s]+$/.test(repo)) continue;
			const [owner, name] = repo.split("/");
			const controller = new AbortController();
			controllers.push(controller);
			card.setAttribute("aria-busy", "true");
			fetch(`https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}`, {
				signal: controller.signal,
				referrerPolicy: "no-referrer",
			})
				.then(async (response) => {
					if (!response.ok) throw new Error(`GitHub API returned ${response.status}`);
					return response.json();
				})
				.then((data: {
					description?: string | null;
					stargazers_count?: number;
					forks?: number;
					license?: { spdx_id?: string | null } | null;
					language?: string | null;
					owner?: { avatar_url?: string };
				}) => {
					if (disposed) return;
					const description = card.querySelector<HTMLElement>(".gc-description");
					if (description) {
						description.textContent = (data.description || localize("未设置描述", "未設定描述", "Description not set")).replace(/:[a-zA-Z0-9_]+:/g, "");
					}
					const setText = (selector: string, value: string) => {
						const element = card.querySelector<HTMLElement>(selector);
						if (element) {
							element.textContent = value;
							const labels: Record<string, string> = { ".gc-stars": localize("星标", "星標", "Stars"), ".gc-forks": localize("派生", "分支", "Forks"), ".gc-license": localize("许可证", "授權條款", "License") };
							const label = labels[selector];
							if (label) element.setAttribute("aria-label", `${label}: ${value}`);
						}
					};
					setText(".gc-stars", formatCompact(data.stargazers_count ?? 0));
					setText(".gc-forks", formatCompact(data.forks ?? 0));
					setText(".gc-license", data.license?.spdx_id || "no-license");
					setText(".gc-language", data.language || localize("未知", "未知", "Unknown"));
					const statValues: Record<string, string> = {
						stars: formatCompact(data.stargazers_count ?? 0),
						forks: formatCompact(data.forks ?? 0),
						license: data.license?.spdx_id || "no-license",
						language: data.language || localize("未知", "未知", "Unknown"),
					};
					for (const stat of card.querySelectorAll<HTMLElement>("[data-github-stats]")) {
						const value = statValues[stat.dataset.githubStats || ""];
						if (value !== undefined) stat.textContent = value;
					}
					const avatar = card.querySelector<HTMLElement>(".gc-avatar");
					if (avatar && data.owner?.avatar_url) {
						avatar.style.backgroundImage = `url("${data.owner.avatar_url}")`;
						avatar.style.backgroundColor = "transparent";
					}
					card.classList.remove("fetch-waiting", "fetch-error");
					card.setAttribute("aria-busy", "false");
				})
				.catch(() => {
					if (disposed || controller.signal.aborted) return;
					card.classList.remove("fetch-waiting");
					card.classList.add("fetch-error");
					card.setAttribute("aria-busy", "false");
				});
		}

		return () => {
			disposed = true;
			for (const controller of controllers) controller.abort();
			for (const timer of copyTimers.values()) clearTimeout(timer);
			root.removeEventListener("click", copyCode);
			root.removeEventListener("click", handleImageClick);
			root.removeEventListener("keydown", handleImageKeyDown);
			root.removeEventListener("load", alignAfterImageLoad, true);
			window.removeEventListener("hashchange", handleHashChange);
			window.removeEventListener("wheel", markUserMovement);
			window.removeEventListener("touchstart", markUserMovement);
			window.removeEventListener("pointerdown", markUserMovement);
			window.removeEventListener("keydown", markUserMovement);
			if (alignFrame !== null) cancelAnimationFrame(alignFrame);
			lightbox?.destroy();
			for (const [image, attributes] of imageAttributes) {
				if (attributes.tabIndex === null) image.removeAttribute("tabindex");
				else image.setAttribute("tabindex", attributes.tabIndex);
				if (attributes.role === null) image.removeAttribute("role");
				else image.setAttribute("role", attributes.role);
				if (attributes.label === null) image.removeAttribute("aria-label");
				else image.setAttribute("aria-label", attributes.label);
			}
		};
	}, [html, cover?.src, cover?.originalSrc, cover?.width, cover?.height, resolvedCoverAlt, locale, localize, reduceMotion]);

	return (
		<article className="ui-markdown-article" ref={rootRef}>
			<div className="prose dark:prose-invert prose-base !max-w-none custom-md" data-pagefind-body={indexForSearch ? true : undefined}>
				{cover && (
					<figure id="post-cover">
						<img
							src={cover.src}
							data-original-src={cover.originalSrc || cover.src}
							alt={resolvedCoverAlt}
							width={cover.width}
							height={cover.height}
							loading="eager"
						/>
					</figure>
				)}
				<div dangerouslySetInnerHTML={{ __html: html }} />
			</div>
			<span ref={liveRef} className="ui-markdown-live sr-only" role="status" aria-live="polite" aria-atomic="true" />
		</article>
	);
}
