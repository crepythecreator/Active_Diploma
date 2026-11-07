/**
 * Не больше max задач одновременно, остальные ждут в очереди. Для тяжёлых запросов статистики:
 * их пересчёт не должен занимать весь пул соединений с БД - иначе ждут обычные запросы пользователей.
 */
export function createLimiter(max: number) {
  let active = 0;
  const queue: (() => void)[] = [];

  const release = () => {
    active -= 1;
    queue.shift()?.();
  };

  return async <T>(task: () => Promise<T>): Promise<T> => {
    if (active >= max) await new Promise<void>((resolve) => queue.push(resolve));
    active += 1;
    try {
      return await task();
    } finally {
      release();
    }
  };
}
