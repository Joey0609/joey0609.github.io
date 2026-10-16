import { siteConfig } from "../config";
import type I18nKey from "./i18nKey";
import { en } from "./languages/en";
import { zh_CN } from "./languages/zh_CN";
import { zh_TW } from "./languages/zh_TW";

export type Locale = "zh_CN" | "zh_TW" | "en";
export type Translation = { [K in I18nKey]: string };
export const locales: { value: Locale; label: string }[] = [
  { value: "zh_CN", label: "简体中文" },
  { value: "zh_TW", label: "繁體中文" },
  { value: "en", label: "English" },
];
export function isLocale(value: unknown): value is Locale {
  return locales.some(locale => locale.value === value);
}
export function getTranslation(lang: string): Translation {
  const normalized = lang.toLowerCase().replace("-", "_");
  return normalized === "en" ? en : normalized === "zh_tw" ? zh_TW : zh_CN;
}
export function i18n(key: I18nKey): string {
  return getTranslation(siteConfig.lang)[key];
}
