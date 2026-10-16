import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
	useEffect,
	useRef,
	useState,
	type KeyboardEvent as ReactKeyboardEvent,
	type PointerEvent as ReactPointerEvent,
} from "react";

import { AUTO_MODE, DARK_MODE, LIGHT_MODE } from "@constants/constants";
import { siteConfig } from "@/config";
import { useI18n } from "@/i18n/LocaleProvider";
import { Icon } from "../../ui/Icon";
import { useTheme, type ThemeMode } from "./ThemeProvider";

const modes: { value: ThemeMode; label: (text: (zhCN: string, zhTW: string, en: string) => string) => string; icon: string }[] = [
	{ value: LIGHT_MODE, label: (text) => text("浅色模式", "淺色模式", "Light mode"), icon: "sun" },
	{ value: DARK_MODE, label: (text) => text("深色模式", "深色模式", "Dark mode"), icon: "moon" },
	{ value: AUTO_MODE, label: (text) => text("跟随系统", "跟隨系統", "System mode"), icon: "system" },
];

export function ThemeControls() {
	const { text } = useI18n();
	const { mode, setMode, hue, setHue, resetHue } = useTheme();
	const reduceMotion = useReducedMotion();
	const rootRef = useRef<HTMLDivElement>(null);
	const modeTriggerRef = useRef<HTMLButtonElement>(null);
	const colorTriggerRef = useRef<HTMLButtonElement>(null);
	const modeItemRefs = useRef<Array<HTMLButtonElement | null>>([]);
	const hueInputRef = useRef<HTMLInputElement>(null);
	const keyboardOpenedMode = useRef(false);
	const [modeOpen, setModeOpen] = useState(false);
	const [colorOpen, setColorOpen] = useState(false);
	const anyOpen = modeOpen || colorOpen;
	const activeMode = modes.find((item) => item.value === mode) ?? modes[2];
	const defaultHue = hue === siteConfig.themeColor.hue;

	useEffect(() => {
		if (!anyOpen) return;
		const closeOnOutsidePointer = (event: PointerEvent) => {
			if (event.target instanceof Node && !rootRef.current?.contains(event.target)) {
				setModeOpen(false);
				setColorOpen(false);
			}
		};
		const closeOnEscape = (event: KeyboardEvent) => {
			if (event.key !== "Escape") return;
			event.preventDefault();
			if (modeOpen) {
				setModeOpen(false);
				modeTriggerRef.current?.focus();
			} else if (colorOpen) {
				setColorOpen(false);
				colorTriggerRef.current?.focus();
			}
		};
		document.addEventListener("pointerdown", closeOnOutsidePointer);
		document.addEventListener("keydown", closeOnEscape);
		return () => {
			document.removeEventListener("pointerdown", closeOnOutsidePointer);
			document.removeEventListener("keydown", closeOnEscape);
		};
	}, [anyOpen, modeOpen, colorOpen]);

	useEffect(() => {
		if (!modeOpen || !keyboardOpenedMode.current) return;
		keyboardOpenedMode.current = false;
		const frame = requestAnimationFrame(() => {
			const checkedIndex = modes.findIndex((item) => item.value === mode);
			modeItemRefs.current[checkedIndex >= 0 ? checkedIndex : modes.length - 1]?.focus();
		});
		return () => cancelAnimationFrame(frame);
	}, [modeOpen, mode]);

	useEffect(() => {
		if (!colorOpen) return;
		const frame = requestAnimationFrame(() => hueInputRef.current?.focus());
		return () => cancelAnimationFrame(frame);
	}, [colorOpen]);

	const focusSelectedMode = () => {
		const checkedIndex = modes.findIndex((item) => item.value === mode);
		modeItemRefs.current[checkedIndex >= 0 ? checkedIndex : modes.length - 1]?.focus();
	};

	const handleModeTriggerKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
		if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
		event.preventDefault();
		keyboardOpenedMode.current = true;
		setColorOpen(false);
		if (modeOpen) {
			keyboardOpenedMode.current = false;
			requestAnimationFrame(focusSelectedMode);
		} else {
			setModeOpen(true);
		}
	};

	const handleModeMenuKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
		if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
		event.preventDefault();
		const currentIndex = modeItemRefs.current.findIndex((item) => item === document.activeElement);
		let nextIndex = currentIndex < 0 ? modes.findIndex((item) => item.value === mode) : currentIndex;
		if (event.key === "Home") nextIndex = 0;
		else if (event.key === "End") nextIndex = modes.length - 1;
		else if (event.key === "ArrowDown") nextIndex = (nextIndex + 1) % modes.length;
		else nextIndex = (nextIndex - 1 + modes.length) % modes.length;
		modeItemRefs.current[nextIndex]?.focus();
	};

	const handleModePointerEnter = (event: ReactPointerEvent<HTMLDivElement>) => {
		if (event.pointerType === "touch") return;
		keyboardOpenedMode.current = false;
		setColorOpen(false);
		setModeOpen(true);
	};

	const handleModePointerLeave = (event: ReactPointerEvent<HTMLDivElement>) => {
		if (event.pointerType === "touch") return;
		setModeOpen(false);
	};

	const cycleMode = () => {
		const currentIndex = modes.findIndex((item) => item.value === mode);
		setMode(modes[(currentIndex + 1) % modes.length].value);
	};

	const transition = reduceMotion
		? { duration: 0 }
		: { type: "spring" as const, stiffness: 380, damping: 30, mass: 0.8 };
	const panelMotion = {
		initial: reduceMotion ? false : { opacity: 0, y: -6, scale: 0.97 },
		animate: { opacity: 1, y: 0, scale: 1 },
		exit: reduceMotion ? { opacity: 0 } : { opacity: 0, y: -4, scale: 0.98 },
		transition,
	};

	return (
		<div className="ui-theme-controls" ref={rootRef}>
			{!siteConfig.themeColor.fixed && (
				<div className="ui-theme-control-group">
					<button
						ref={colorTriggerRef}
						className="ui-icon-button"
						type="button"
						aria-label={text("主题颜色", "主題色彩", "Theme color")}
						aria-haspopup="dialog"
						aria-expanded={colorOpen}
						onClick={() => {
							setModeOpen(false);
							setColorOpen((open) => !open);
						}}
					>
						<Icon name="palette" />
					</button>
					<AnimatePresence>
						{colorOpen && (
							<motion.div
								className="ui-popover ui-theme-color-popover"
								role="dialog"
								aria-label={text("主题颜色", "主題色彩", "Theme color")}
								{...panelMotion}
							>
								<div className="ui-theme-color-heading">
									<div className="ui-theme-color-label-group">
										<label className="ui-theme-color-title" htmlFor="theme-hue">
											{text("主题颜色", "主題色彩", "Theme color")}
										</label>
										<button
											className={`ui-theme-reset-button${defaultHue ? " ui-theme-reset-hidden" : ""}`}
											type="button"
											aria-label={text("恢复默认", "還原預設", "Reset to default")}
											aria-hidden={defaultHue}
											tabIndex={defaultHue ? -1 : 0}
											disabled={defaultHue}
											onClick={resetHue}
										>
											<Icon name="reset" size={14} />
										</button>
									</div>
									<output htmlFor="theme-hue">{hue}</output>
								</div>
								<input
									ref={hueInputRef}
									id="theme-hue"
									className="ui-theme-hue-slider"
									type="range"
									min={0}
									max={360}
									step={5}
									value={hue}
									aria-label={text("主题色", "主題色", "Theme Color")}
									onChange={(event) => setHue(Number(event.currentTarget.value))}
								/>
							</motion.div>
						)}
					</AnimatePresence>
				</div>
			)}

			<div
				className="ui-theme-control-group"
				onPointerEnter={handleModePointerEnter}
				onPointerLeave={handleModePointerLeave}
			>
				<button
					ref={modeTriggerRef}
					className="ui-icon-button"
					type="button"
					aria-label={text("浅色/深色模式", "淺色/深色模式", "Light/dark mode")}
					title={activeMode.label(text)}
					aria-haspopup="menu"
					aria-expanded={modeOpen}
					onKeyDown={handleModeTriggerKeyDown}
					onClick={cycleMode}
				>
					<Icon name={activeMode.icon} />
				</button>
				<AnimatePresence>
					{modeOpen && (
						<motion.div
							className="ui-popover ui-theme-mode-popover"
							role="menu"
							aria-label={text("颜色主题", "色彩主題", "Color theme")}
							onKeyDown={handleModeMenuKeyDown}
							{...panelMotion}
						>
							{modes.map((item, index) => (
								<button
									key={item.value}
									className="ui-popover-item"
									ref={(element) => {
										modeItemRefs.current[index] = element;
									}}
									type="button"
									role="menuitemradio"
									aria-checked={mode === item.value}
									onClick={() => {
										setMode(item.value);
										setModeOpen(false);
										modeTriggerRef.current?.focus();
									}}
								>
									<Icon name={item.icon} />
									<span>{item.label(text)}</span>
								</button>
							))}
						</motion.div>
					)}
				</AnimatePresence>
			</div>
		</div>
	);
}

