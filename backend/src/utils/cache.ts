/**
 * Кэш в памяти процесса для тяжёлых агрегатов (статистика, «О сервисе»): данные меняются медленно,
 * а считаются по всем записям. Одновременные запросы ждут один и тот же расчёт; ошибка не кэшируется.
 * Backend - один процесс; при нескольких копиях у каждой будет свой кэш (это допустимо: только TTL, без сброса).
 */
const store = new Map<string, { expires: number; value: Promise<unknown> }>();

/** Ключей у статистики немного (периоды), но from/to приходят из адреса - не даём кэшу расти бесконечно */
const MAX_KEYS = 200;

export function cached<T>(key: string, ttlMs: number, load: () => Promise<T>): Promise<T> {
  const now = Date.now();
  const hit = store.get(key);
  if (hit && hit.expires > now) return hit.value as Promise<T>;

  if (store.size >= MAX_KEYS) {
    for (const [k, entry] of store) if (entry.expires <= now) store.delete(k);
    if (store.size >= MAX_KEYS) store.clear();
  }
  const value = load();
  store.set(key, { expires: now + ttlMs, value });
  value.catch(() => {
    if (store.get(key)?.value === value) store.delete(key);
  });
  return value;
}

/** Ключ периода статистики: «2026-09-01T00:00:00.000Z..» (пусто - без границы) */
export const periodKey = (period: { from?: Date; to?: Date }) =>
  `${period.from?.toISOString() ?? ""}..${period.to?.toISOString() ?? ""}`;
