import "reflect-metadata";
import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { z } from "zod";
import path from "node:path";
import { env } from "./config/env";
import { errorHandler, notFound } from "./middleware/error";
import { apiRouter } from "./routes";

// Стандартные сообщения zod - по-русски (свои тексты в схемах их перекрывают);
// пропущенное поле - «Обязательное поле», а не «ожидалось string, получено undefined»
z.config(z.locales.ru());
z.config({
  customError: (issue) => (issue.code === "invalid_type" && issue.input === undefined ? "Обязательное поле" : undefined),
});

/** Express-приложение без запуска сервера - удобно для тестов */
export function createApp() {
  const app = express();

  // За nginx: настоящий IP клиента - из X-Forwarded-For (для ограничения попыток входа)
  app.set("trust proxy", 1);
  app.use(helmet());
  // Фронт ходит через прокси на тот же домен; CORS нужен только для запросов с другого адреса (CORS_ORIGIN)
  app.use(cors({ origin: env.CORS_ORIGIN, credentials: true }));
  app.use(express.json({ limit: "100kb" }));
  app.use(cookieParser());

  // Загруженные обложки: имена случайные и не меняются - кэшируем надолго (nginx проксирует /uploads сюда)
  app.use("/uploads", express.static(path.resolve(env.UPLOAD_DIR), { maxAge: "30d", immutable: true, index: false }));

  app.use("/api", apiRouter);
  app.use("/api", notFound);
  app.use(errorHandler);
  return app;
}
