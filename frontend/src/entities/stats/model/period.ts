import type { AttendanceCounts, StatsPeriodRange } from "./types";

/** Период статистики: текущий семестр, учебный год или всё время */
export type StatsPeriod = "semester" | "year" | "all";

export const STATS_PERIODS: { value: StatsPeriod; label: string }[] = [
  { value: "semester", label: "Семестр" },
  { value: "year", label: "Учебный год" },
  { value: "all", label: "Всё время" },
];

export const isStatsPeriod = (value: string | null): value is StatsPeriod => STATS_PERIODS.some((p) => p.value === value);

/**
 * Границы периода (как semesterOf в shared/lib): осенний семестр — сентябрь–январь, весенний — февраль–август;
 * учебный год — с 1 сентября по 31 августа
 */
export function periodRange(period: StatsPeriod, now = new Date()): StatsPeriodRange {
  if (period === "all") return {};
  const y = now.getFullYear();
  const m = now.getMonth();
  const startYear = m >= 8 ? y : y - 1;
  if (period === "year") {
    return { from: new Date(startYear, 8, 1).toISOString(), to: new Date(startYear + 1, 8, 1).toISOString() };
  }
  const autumn = m >= 8 || m === 0;
  return autumn
    ? { from: new Date(startYear, 8, 1).toISOString(), to: new Date(startYear + 1, 1, 1).toISOString() }
    : { from: new Date(y, 1, 1).toISOString(), to: new Date(y, 8, 1).toISOString() };
}

/** Явка по завершённым: пришли / записались на завершённые; null — завершённых с записью ещё нет */
export const attendanceRate = (c: AttendanceCounts): number | null =>
  c.completedRegistered > 0 ? c.attended / c.completedRegistered : null;

/** «70%» или «—» */
export const formatRate = (rate: number | null) => (rate === null ? "—" : `${Math.round(rate * 100)}%`);
