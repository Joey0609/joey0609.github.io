import { AnimatePresence, motion } from "motion/react";
import { useOrbitMotion } from "../orbit/MotionPreference";
import { Link } from "../../ui/Link";
import { Icon } from "../../ui/Icon";
import { useEffect, useRef, useState } from "react";
import { useI18n } from "../../i18n/LocaleProvider";

type SearchItem = {
	url: string;
	title: string;
	excerpt?: string;
	text?: string;
	excerptIsHtml?: boolean;
};
type FallbackItem = { title: string; url: string; text: string };
type PagefindData = { url?: string; meta?: { title?: string }; excerpt?: string };
type PagefindResult = { data: PagefindData | (() => Promise<PagefindData>) };
type PagefindApi = { search: (query: string) => Promise<{ results: PagefindResult[] }> };

const pagefindModuleUrl = "/pagefind/pagefind.js";
let pagefindPromise: Promise<PagefindApi> | undefined;
const hasChinese = (value: string) => /\p{Script=Han}/u.test(value);
const normalized = (value: string) => value.replace(/\s+/g, " ").trim().toLocaleLowerCase();

function loadPagefind(): Promise<PagefindApi> {
	if (!pagefindPromise) {
		pagefindPromise = import(/* @vite-ignore */ pagefindModuleUrl).then((module) => {
			const api = (module.default ?? module) as PagefindApi;
			if (typeof api.search !== "function") throw new Error("Pagefind search is unavailable.");
			return api;
		});
	}
	return pagefindPromise;
}

async function searchPagefind(query: string): Promise<SearchItem[]> {
	const api = await loadPagefind();
	const response = await api.search(query);
	const results = await Promise.all(
		(response.results ?? []).map(async ({ data }) =>
			typeof data === "function" ? data() : data,
		),
	);
	return results
		.filter((item): item is PagefindData & { url: string } => Boolean(item.url))
		.map((item) => ({
			url: item.url,
			title: item.meta?.title ?? item.url,
			excerpt: item.excerpt ?? "",
			excerptIsHtml: true,
		}));
}

async function searchFallback(query: string): Promise<SearchItem[]> {
	const response = await fetch("/_generated/search.json");
	if (!response.ok) throw new Error(`Search fallback failed (${response.status}).`);
	const entries = (await response.json()) as FallbackItem[];
	const needle = normalized(query);
	return entries
		.filter((item) => normalized(`${item.title} ${item.text}`).includes(needle))
		.map((item) => {
			const position = normalized(item.text).indexOf(needle);
			const start = Math.max(0, position - 45);
			return { title: item.title, url: item.url, text: `${start ? "…" : ""}${item.text.slice(start, start + 190)}${item.text.length > start + 190 ? "…" : ""}` };
		});
}

export function Search() {
	const { text } = useI18n();
	const { reduced: reduceMotion } = useOrbitMotion();
	const rootRef = useRef<HTMLDivElement>(null);
	const mobileButtonRef = useRef<HTMLButtonElement>(null);
	const desktopInputRef = useRef<HTMLInputElement>(null);
	const mobileInputRef = useRef<HTMLInputElement>(null);
	const queryId = useRef(0);
	const [keyword, setKeyword] = useState("");
	const [results, setResults] = useState<SearchItem[]>([]);
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState(false);
	const [open, setOpen] = useState(false);
	const [mobileOpen, setMobileOpen] = useState(false);

	useEffect(() => {
		if (!open) return;
		const closeOnOutsidePointer = (event: PointerEvent) => {
			if (event.target instanceof Node && !rootRef.current?.contains(event.target)) {
				setOpen(false);
				setMobileOpen(false);
			}
		};
		const closeOnEscape = (event: KeyboardEvent) => {
			if (event.key !== "Escape") return;
			setOpen(false);
			setMobileOpen(false);
			if (mobileOpen) mobileButtonRef.current?.focus();
			else desktopInputRef.current?.focus();
		};
		document.addEventListener("pointerdown", closeOnOutsidePointer);
		document.addEventListener("keydown", closeOnEscape);
		return () => {
			document.removeEventListener("pointerdown", closeOnOutsidePointer);
			document.removeEventListener("keydown", closeOnEscape);
		};
	}, [open, mobileOpen]);

	useEffect(() => {
		const id = ++queryId.current;
		const query = keyword.trim();
		if (!query) {
			setResults([]);
			setLoading(false);
			setError(false);
			return;
		}

		setLoading(true);
		setError(false);
		const timer = window.setTimeout(async () => {
			try {
				if (import.meta.env.DEV) {
					const matches = await searchFallback(query);
					if (id === queryId.current) setResults(matches);
					return;
				}
				let matches: SearchItem[] = [];
				let pagefindFailed = false;
				try {
					matches = await searchPagefind(query);
				} catch {
					pagefindFailed = true;
				}
				if (pagefindFailed || (matches.length === 0 && hasChinese(query))) {
					matches = await searchFallback(query);
				}
				if (id === queryId.current) setResults(matches);
			} catch {
				if (id === queryId.current) {
					setResults([]);
					setError(true);
				}
			} finally {
				if (id === queryId.current) setLoading(false);
			}
		}, 150);
		return () => window.clearTimeout(timer);
	}, [keyword]);

	const transition = reduceMotion
		? { duration: 0 }
		: { type: "spring" as const, stiffness: 380, damping: 30, mass: 0.8 };
	const showPanel = open && (mobileOpen || keyword.trim().length > 0 || documentHasFocus());
	function documentHasFocus() {
		return typeof document !== "undefined" && rootRef.current?.contains(document.activeElement) === true;
	}
	const openMobile = () => {
		setMobileOpen(true);
		setOpen(true);
		requestAnimationFrame(() => mobileInputRef.current?.focus());
	};

	return (
		<div className="ui-search" ref={rootRef} onBlur={event => {
			if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) {
				setOpen(false);
				setMobileOpen(false);
			}
		}}>
			<div className="ui-search-desktop">
				<span className="ui-search-icon"><Icon name="search" size={20} /></span>
				<input
					ref={desktopInputRef}
					className="ui-search-input"
					type="search"
					value={keyword}
					placeholder={text("搜索", "搜尋", "Search")}
					aria-label={text("搜索", "搜尋", "Search")}
					aria-expanded={showPanel}
					autoComplete="off"
					onFocus={() => setOpen(true)}
					onChange={(event) => setKeyword(event.currentTarget.value)}
				/>
			</div>
			<button
				ref={mobileButtonRef}
				className="ui-icon-button ui-search-mobile-button"
				type="button"
				aria-label={text("打开搜索", "開啟搜尋", "Open search")}
				aria-expanded={mobileOpen}
				onClick={openMobile}
			>
				<Icon name="search" size={20} />
			</button>
			<AnimatePresence>
				{showPanel && (
					<motion.section
						className="ui-search-panel"
						role="dialog"
						aria-label={text("搜索结果", "搜尋結果", "Search results")}
						initial={reduceMotion ? false : { opacity: 0, y: -6, scale: 0.97 }}
						animate={{ opacity: 1, y: 0, scale: 1 }}
						exit={{ opacity: 0, y: -4, scale: 0.98 }}
						transition={transition}
					>
						<div className="ui-search-mobile-input-wrap">
							<span className="ui-search-icon"><Icon name="search" size={20} /></span>
							<input
								ref={mobileInputRef}
								className="ui-search-input"
								type="search"
								value={keyword}
								placeholder={text("搜索", "搜尋", "Search")}
								aria-label={text("搜索", "搜尋", "Search")}
								autoComplete="off"
								onChange={(event) => setKeyword(event.currentTarget.value)}
							/>
							<button className="ui-icon-button" type="button" aria-label={text("关闭搜索", "關閉搜尋", "Close search")} onClick={() => {
								setOpen(false);
								setMobileOpen(false);
								mobileButtonRef.current?.focus();
							}}><Icon name="close" size={20} /></button>
						</div>
						<div className="ui-search-results" aria-live="polite" aria-busy={loading}>
							{loading ? <p role="status">{text("正在搜索…", "正在搜尋…", "Searching…")}</p> : null}
							{error ? <p role="alert">{text("搜索暂不可用，请重试。", "搜尋暫時無法使用，請重試。", "Search is unavailable. Please try again.")}</p> : null}
							{!loading && !error && keyword.trim() && results.length === 0 ? <p>{text("没有找到结果。", "找不到結果。", "No results found.")}</p> : null}
							{!loading && results.map((item) => (
								<Link className="ui-search-result" to={item.url} key={`${item.url}:${item.title}`} onClick={() => {
									setOpen(false);
									setMobileOpen(false);
								}}>
									<strong>{item.title}</strong>
									{item.excerptIsHtml ? (
										<span dangerouslySetInnerHTML={{ __html: item.excerpt ?? "" }} />
									) : item.text ? <span>{item.text}</span> : null}
								</Link>
							))}
						</div>
					</motion.section>
				)}
			</AnimatePresence>
		</div>
	);
}
