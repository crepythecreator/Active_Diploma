// Первым: размер пула потоков libuv задаётся до его первого использования
import "./config/threadpool";
import { AppDataSource } from "./config/data-source";
import { serverDatabaseOptions } from "./config/database";
import { env } from "./config/env";
import { createApp } from "./app";
import { startScheduler } from "./services/scheduler.service";
import { logInternalError } from "./middleware/error";

async function main() {
  // Пул и таймауты - только серверу, не CLI миграций (config/database.ts)
  AppDataSource.setOptions(serverDatabaseOptions);
  await AppDataSource.initialize();
  const server = createApp().listen(env.PORT, () => {
    console.log(`API: http://localhost:${env.PORT}/api (${env.NODE_ENV})`);
  });
  const scheduler = startScheduler();

  // Docker останавливает контейнер SIGTERM - дожидаемся текущих запросов и закрываем БД
  const shutdown = () => {
    void scheduler.stop();
    server.close(() => {
      AppDataSource.destroy().finally(() => process.exit(0));
    });
  };
  process.on("SIGTERM", shutdown);
  process.on("SIGINT", shutdown);
}

main().catch((error) => {
  logInternalError("Не удалось запустить сервер", error);
  process.exit(1);
});
