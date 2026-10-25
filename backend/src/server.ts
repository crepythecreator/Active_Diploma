import { AppDataSource } from "./config/data-source";
import { env } from "./config/env";
import { createApp } from "./app";

async function main() {
  await AppDataSource.initialize();
  const server = createApp().listen(env.PORT, () => {
    console.log(`API: http://localhost:${env.PORT}/api (${env.NODE_ENV})`);
  });

  // Docker останавливает контейнер SIGTERM — дожидаемся текущих запросов и закрываем БД
  const shutdown = () => {
    server.close(() => {
      AppDataSource.destroy().finally(() => process.exit(0));
    });
  };
  process.on("SIGTERM", shutdown);
  process.on("SIGINT", shutdown);
}

main().catch((error) => {
  console.error("Не удалось запустить сервер:", error);
  process.exit(1);
});
