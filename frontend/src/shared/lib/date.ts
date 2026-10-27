import { plural } from "./plural";

const MONTHS_SHORT = ["янв", "фев", "мар", "апр", "мая", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"];

/** «14 окт», «09 окт» - день двумя цифрами и короткий месяц без точки */
export function formatDayMonth(value: Date | string): string {
  const date = typeof value === "string" ? new Date(value) : value;
  const day = String(date.getDate()).padStart(2, "0");
  return `${day} ${MONTHS_SHORT[date.getMonth()]}`;
}

/** «только что», «5 мин назад», «3 ч назад», «вчера», иначе «14 окт» */
export function formatRelative(value: Date | string, now: Date = new Date()): string {
  const date = typeof value === "string" ? new Date(value) : value;
  const minutes = Math.floor((now.getTime() - date.getTime()) / 60000);
  if (minutes < 1) return "только что";
  if (minutes < 60) return `${minutes} мин назад`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} ч назад`;

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (date.toDateString() === yesterday.toDateString()) return "вчера";
  return formatDayMonth(date);
}

/** Учебный год: с сентября - «2026–2027», до сентября - «2025–2026» */
export function academicYear(now: Date = new Date()): string {
  const start = now.getMonth() >= 8 ? now.getFullYear() : now.getFullYear() - 1;
  return `${start}–${start + 1}`;
}

const MONTHS_GENITIVE = [
  "января", "февраля", "марта", "апреля", "мая", "июня",
  "июля", "августа", "сентября", "октября", "ноября", "декабря",
];
const WEEKDAYS_SHORT = ["вс", "пн", "вт", "ср", "чт", "пт", "сб"];

const toDate = (value: Date | string) => (typeof value === "string" ? new Date(value) : value);
const hhmm = (d: Date) => `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;

/** «24 октября» */
export function formatDayMonthLong(value: Date | string): string {
  const d = toDate(value);
  return `${d.getDate()} ${MONTHS_GENITIVE[d.getMonth()]}`;
}

/** «24 октября, сб · 16:00–19:00» (если конец в другой день - «… 16:00 – 25 октября, 12:00») */
export function formatEventDateTime(start: Date | string, end: Date | string): string {
  const s = toDate(start);
  const e = toDate(end);
  const head = `${formatDayMonthLong(s)}, ${WEEKDAYS_SHORT[s.getDay()]}`;
  if (s.toDateString() === e.toDateString()) return `${head} · ${hhmm(s)}–${hhmm(e)}`;
  return `${head} · ${hhmm(s)} – ${formatDayMonthLong(e)}, ${hhmm(e)}`;
}

const WEEKDAYS_LONG = ["воскресенье", "понедельник", "вторник", "среда", "четверг", "пятница", "суббота"];

/** «24 октября 2026, суббота» */
export function formatFullDate(value: Date | string): string {
  const d = toDate(value);
  return `${formatDayMonthLong(d)} ${d.getFullYear()}, ${WEEKDAYS_LONG[d.getDay()]}`;
}

/** «24 октября, 16:00» */
export function formatDayMonthTime(value: Date | string): string {
  const d = toDate(value);
  return `${formatDayMonthLong(d)}, ${hhmm(d)}`;
}

/** «16:00–19:00»; если конец в другой день - «10:00 – 28 октября, 18:00» */
export function formatTimeRange(start: Date | string, end: Date | string): string {
  const s = toDate(start);
  const e = toDate(end);
  if (s.toDateString() === e.toDateString()) return `${hhmm(s)}–${hhmm(e)}`;
  return `${hhmm(s)} – ${formatDayMonthTime(e)}`;
}

/** Длительность: «45 мин», «3 часа», «1 ч 30 мин», «2 дня» */
export function formatDuration(start: Date | string, end: Date | string): string {
  const minutes = Math.max(0, Math.round((toDate(end).getTime() - toDate(start).getTime()) / 60000));
  if (minutes >= 24 * 60) {
    const days = Math.round(minutes / (24 * 60));
    return `${days} ${plural(days, ["день", "дня", "дней"])}`;
  }
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest} мин`;
  if (rest === 0) return `${hours} ${plural(hours, ["час", "часа", "часов"])}`;
  return `${hours} ч ${rest} мин`;
}

/** «16:40» → 1000 минут от полуночи */
export const toMinutes = (time: string) => {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
};

/** 1000 → «16:40» */
export const fromMinutes = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

/**
 * Варианты времени для выпадающего списка: от from до to включительно с шагом step минут.
 * extra - уже выбранное значение не по сетке (например, 16:42 из старых данных), чтобы оно не пропало.
 */
export function timeOptions(from = "00:00", to = "23:55", step = 5, extra?: string): string[] {
  const times: string[] = [];
  for (let m = toMinutes(from); m <= toMinutes(to); m += step) times.push(fromMinutes(m));
  if (extra && !times.includes(extra)) times.push(extra);
  return times.sort();
}

const MONTHS_NOMINATIVE = [
  "Январь", "Февраль", "Март", "Апрель", "Май", "Июнь",
  "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь",
];

/** Месяц в формате «2026-10» */
export const toMonthKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;

/** «2026-10» → «Октябрь 2026» */
export function formatMonthKey(key: string): string {
  const [year, month] = key.split("-").map(Number);
  return `${MONTHS_NOMINATIVE[month - 1]} ${year}`;
}

/** Список месяцев для выбора: текущий и следующие count-1 */
export function monthOptions(count = 6, from: Date = new Date()): { value: string; label: string }[] {
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(from.getFullYear(), from.getMonth() + i, 1);
    const value = toMonthKey(d);
    return { value, label: formatMonthKey(value) };
  });
}

/** Границы месяца «2026-10» для фильтра API: [первое число 00:00, первое число следующего месяца) */
export function monthRange(key: string): { dateFrom: string; dateTo: string } {
  const [year, month] = key.split("-").map(Number);
  return {
    dateFrom: new Date(year, month - 1, 1).toISOString(),
    dateTo: new Date(year, month, 1).toISOString(),
  };
}

const SEASONS = ["Зима", "Зима", "Весна", "Весна", "Весна", "Лето", "Лето", "Лето", "Осень", "Осень", "Осень", "Зима"];

/** Сезон по дате: { name: "Осень", year: 2026 } */
export function seasonOf(d: Date = new Date()): { name: string; year: number } {
  return { name: SEASONS[d.getMonth()], year: d.getFullYear() };
}

export interface Semester {
  season: "autumn" | "spring";
  /** Год начала семестра: осенний семестр 2026 длится до конца января 2027 */
  year: number;
  /** «Осенний семестр» */
  label: string;
}

/** Семестр по дате: осенний - сентябрь–январь, весенний - февраль–август */
export function semesterOf(value: Date | string = new Date()): Semester {
  const d = toDate(value);
  const month = d.getMonth();
  if (month >= 8) return { season: "autumn", year: d.getFullYear(), label: "Осенний семестр" };
  if (month === 0) return { season: "autumn", year: d.getFullYear() - 1, label: "Осенний семестр" };
  return { season: "spring", year: d.getFullYear(), label: "Весенний семестр" };
}

export const isSameSemester = (a: Semester, b: Semester) => a.season === b.season && a.year === b.year;

/** «2026-10» → «октября» (для «Это все события октября») */
export function formatMonthGenitive(key: string): string {
  const month = Number(key.split("-")[1]);
  return MONTHS_GENITIVE[month - 1];
}
