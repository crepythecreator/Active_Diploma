import { logInternalError } from "../middleware/error";

/**
 * Кэш в памяти процесса для тяжёлых агрегатов (статистика, «О сервисе»): данные меняются медленно,
 * а считаются по всем записям. Одновременные запросы ждут один и тот же расчёт; ошибка не кэшируется.
 * После ttl значение ещё staleMs отдаётся сразу, а пересчёт идёт в фоне (один на ключ) - пользователь
 * не ждёт пересчёта, кроме самого первого. Backend - один процесс; при нескольких копиях кэш у каждой свой.
 */
interface Entry {
  value: Promise<unknown>;
  freshUntil: number;
  staleUntil: number;
  refreshing: boolean;
}

const store = new Map<string, Entry>();

/** Ключей у статистики немного (периоды), но from/to приходят из адреса - не даём кэшу расти бесконечно */
const MAX_KEYS = 200;

const entry = (value: Promise<unknown>, ttlMs: number, staleMs: number): Entry => {
  const now = Date.now();
  return { value, freshUntil: now + ttlMs, staleUntil: now + ttlMs + staleMs, refreshing: false };
};

export function cached<T>(key: string, ttlMs: number, load: () => Promise<T>, staleMs = 0): Promise<T> {
  const now = Date.now();
  const hit = store.get(key);
  if (hit && now < hit.freshUntil) return hit.value as Promise<T>;

  // Устарело, но ещё годится: отдаём прежнее, пересчитываем в фоне; ошибка пересчёта - прежнее остаётся
  if (hit && now < hit.staleUntil) {
    if (!hit.refreshing) {
      hit.refreshing = true;
      load().then(
        (value) => store.set(key, entry(Promise.resolve(value), ttlMs, staleMs)),
        (error: unknown) => {
          hit.refreshing = false;
          logInternalError("Кэш: не удалось пересчитать данные", error);
        },
      );
    }
    return hit.value as Promise<T>;
  }

  if (store.size >= MAX_KEYS) {
    for (const [k, e] of store) if (e.staleUntil <= now) store.delete(k);
    if (store.size >= MAX_KEYS) store.clear();
  }
  const value = load();
  store.set(key, entry(value, ttlMs, staleMs));
  value.catch(() => {
    if (store.get(key)?.value === value) store.delete(key);
  });
  return value;
}

/** Ключ периода статистики: «2026-09-01T00:00:00.000Z..» (пусто - без границы) */
export const periodKey = (period: { from?: Date; to?: Date }) =>
  `${period.from?.toISOString() ?? ""}..${period.to?.toISOString() ?? ""}`;
