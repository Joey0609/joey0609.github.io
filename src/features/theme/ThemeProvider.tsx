import {
	createContext,
	useCallback,
	useContext,
	useEffect,
	useMemo,
	useState,
	type ReactNode,
} from "react";

import { AUTO_MODE, DARK_MODE, DEFAULT_THEME, LIGHT_MODE } from "@constants/constants";
import { expressiveCodeConfig, siteConfig } from "@/config";

export type ThemeMode = "light" | "dark" | "auto";

type ThemeContextValue = {
	mode: ThemeMode;
	setMode: (mode: ThemeMode) => void;
	hue: number;
	setHue: (hue: number) => void;
	resetHue: () => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);
const DEFAULT_HUE = siteConfig.themeColor.hue;

function readStoredValue(key: string): string | null {
	try {
		return window.localStorage.getItem(key);
	} catch {
		return null;
	}
}

function storeValue(key: string, value: string): void {
	try {
		window.localStorage.setItem(key, value);
	} catch {
		// Theme controls remain usable when browser storage is disabled.
	}
}

function getStoredMode(): ThemeMode {
	const stored = readStoredValue("theme");
	return stored === LIGHT_MODE || stored === DARK_MODE || stored === AUTO_MODE
		? stored
		: DEFAULT_THEME;
}

function getStoredHue(): number {
	const stored = readStoredValue("hue");
	if (stored === null || stored.trim() === "") return DEFAULT_HUE;
	const parsed = Number(stored);
	return Number.isFinite(parsed) && parsed >= 0 && parsed <= 360
		? Math.round(parsed / 5) * 5
		: DEFAULT_HUE;
}

function applyMode(mode: ThemeMode): void {
	const isDark =
		mode === DARK_MODE ||
		(mode === AUTO_MODE && window.matchMedia("(prefers-color-scheme: dark)").matches);
	document.documentElement.classList.toggle("dark", isDark);
	document.documentElement.setAttribute("data-theme", expressiveCodeConfig.theme);
}

export function ThemeProvider({ children }: { children: ReactNode }) {
	const [mode, setModeState] = useState<ThemeMode>(DEFAULT_THEME);
	const [hue, setHueState] = useState(DEFAULT_HUE);

	useEffect(() => {
		const storedMode = getStoredMode();
		const storedHue = getStoredHue();
		setModeState(storedMode);
		setHueState(storedHue);
		applyMode(storedMode);
		document.documentElement.style.setProperty("--hue", String(storedHue));
	}, []);

	useEffect(() => {
		const preference = window.matchMedia("(prefers-color-scheme: dark)");
		const handleChange = () => {
			if (mode === AUTO_MODE) applyMode(AUTO_MODE);
		};
		preference.addEventListener("change", handleChange);
		return () => preference.removeEventListener("change", handleChange);
	}, [mode]);

	const setMode = useCallback((nextMode: ThemeMode) => {
		setModeState(nextMode);
		storeValue("theme", nextMode);
		applyMode(nextMode);
	}, []);

	const setHue = useCallback((nextHue: number) => {
		const safeHue = Math.min(360, Math.max(0, Math.round(nextHue / 5) * 5));
		setHueState(safeHue);
		storeValue("hue", String(safeHue));
		document.documentElement.style.setProperty("--hue", String(safeHue));
	}, []);

	const resetHue = useCallback(() => {
		setHueState(DEFAULT_HUE);
		storeValue("hue", String(DEFAULT_HUE));
		document.documentElement.style.setProperty("--hue", String(DEFAULT_HUE));
	}, []);

	const value = useMemo(
		() => ({ mode, setMode, hue, setHue, resetHue }),
		[mode, setMode, hue, setHue, resetHue],
	);

	return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
	const context = useContext(ThemeContext);
	if (!context) throw new Error("useTheme must be used within ThemeProvider");
	return context;
}
