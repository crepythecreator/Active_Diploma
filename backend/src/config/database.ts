import type { DataSourceOptions, Logger } from "typeorm";
import { env } from "./env";

/** Медленные запросы - в лог (только текст SQL: в параметрах бывают личные данные), ошибки и так уходят в обработчик */
class SlowQueryLogger implements Logger {
  logQuerySlow(time: number, query: string) {
    console.warn(`Медленный запрос (${time} мс): ${query.replace(/\s+/g, " ").slice(0, 500)}`);
  }
  logQuery() {}
  logQueryError() {}
  logSchemaBuild() {}
  logMigration() {}
  log() {}
}

/**
 * Пул и таймауты БД для работающего сервера (server.ts). CLI TypeORM - миграции, сид - идёт без них:
 * построение индекса на большой таблице не должно обрываться через 10 секунд.
 */
export const serverDatabaseOptions = {
  // pg.Pool: соединений не больше max; ждать свободное - не дольше 5 с, иначе ошибка, а не зависание запроса
  extra: {
    max: env.DB_POOL_MAX,
    connectionTimeoutMillis: 5_000,
    idleTimeoutMillis: 30_000,
    // Зависший запрос не держит соединение; транзакция, брошенная посреди работы, не держит блокировки строк
    statement_timeout: env.DB_STATEMENT_TIMEOUT_MS,
    idle_in_transaction_session_timeout: 30_000,
  },
  maxQueryExecutionTime: env.DB_SLOW_QUERY_MS,
  logger: new SlowQueryLogger(),
} satisfies Partial<DataSourceOptions>;
