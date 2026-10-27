import { randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import path from "node:path";
import type { RequestHandler } from "express";
import multer from "multer";
import { env } from "../config/env";
import { HttpError } from "./error";

/** Обложки лежат в UPLOAD_DIR/covers и раздаются по /uploads/covers/<файл> (app.ts) */
export const COVERS_DIR = path.resolve(env.UPLOAD_DIR, "covers");
mkdirSync(COVERS_DIR, { recursive: true });

const MAX_COVER_BYTES = 10 * 1024 * 1024;
const EXTENSIONS: Record<string, string> = { "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp" };

const coverUpload = multer({
  storage: multer.diskStorage({
    destination: COVERS_DIR,
    // Своё имя файла: случайное, с расширением по типу - имя от пользователя в путь не попадает
    filename: (_req, file, cb) => cb(null, `${randomUUID()}${EXTENSIONS[file.mimetype]}`),
  }),
  limits: { fileSize: MAX_COVER_BYTES, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (EXTENSIONS[file.mimetype]) cb(null, true);
    else cb(new HttpError(400, "Обложка - JPG, PNG или WebP"));
  },
});

/** Один файл в поле «file»; ошибки multer → понятные HttpError */
export const uploadCover: RequestHandler = (req, res, next) => {
  coverUpload.single("file")(req, res, (err: unknown) => {
    if (err instanceof multer.MulterError) {
      return next(new HttpError(err.code === "LIMIT_FILE_SIZE" ? 413 : 400, err.code === "LIMIT_FILE_SIZE" ? "Файл больше 10 МБ" : "Не удалось загрузить файл"));
    }
    next(err);
  });
};
