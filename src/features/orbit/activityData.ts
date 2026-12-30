export type ActivityData = { start: string; counts: number[]; levels: string };
export const DAY = 86_400_000;

export function lastDay(data: ActivityData) {
  return Date.parse(data.start) + (data.counts.length - 1) * DAY;
}

// GitHub returns whole weeks starting on Sunday, up to and including today.
export function isActivity(value: unknown): value is ActivityData {
  if (!value || typeof value !== "object") return false;
  const { start, counts, levels } = value as Partial<ActivityData>;
  if (typeof start !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(start)) return false;
  const first = new Date(start);
  return first.getUTCDay() === 0 && first.toISOString().startsWith(start) &&
    Array.isArray(counts) && counts.length >= 365 && counts.length <= 371 &&
    typeof levels === "string" && levels.length === counts.length && /^[0-4]+$/.test(levels) &&
    counts.every((n, i) => Number.isSafeInteger(n) && n >= 0 && (n === 0) === (levels[i] === "0"));
}
