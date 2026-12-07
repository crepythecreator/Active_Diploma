import "reflect-metadata";
import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { z } from "zod";
import { env } from "./config/env";
import { errorHandler, notFound } from "./middleware/error";
import { apiRouter } from "./routes";
import { AVATARS_DIR, COVERS_DIR, UPLOAD_IMAGE_NAME } from "./services/uploadStorage.service";
import { AppDataSource } from "./config/data-source";
import { User } from "./models/User";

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

  const uploadOptions = { maxAge: "30d", immutable: true, index: false, redirect: false } as const;
  app.use("/uploads/covers", express.static(COVERS_DIR, uploadOptions));
  // В старых данных исходник и кадр лежат в одной папке. Публично выдаём только текущий кадр.
  app.get("/uploads/avatars/:name", async (req, res, next) => {
    const name = req.params.name;
    if (!UPLOAD_IMAGE_NAME.test(name) ||
      !(await AppDataSource.getRepository(User).existsBy({ avatarUrl: `/uploads/avatars/${name}` }))) {
      return notFound(req, res, next);
    }
    res.sendFile(name, { ...uploadOptions, root: AVATARS_DIR }, (error) => {
      if (error && "status" in error && error.status === 404) notFound(req, res, next);
      else if (error) next(error);
    });
  });

  app.use("/api", apiRouter);
  app.use("/api", notFound);
  app.use(errorHandler);
  return app;
}
