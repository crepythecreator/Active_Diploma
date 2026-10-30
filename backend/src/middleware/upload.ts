import { randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import path from "node:path";
import type { RequestHandler } from "express";
import multer from "multer";
import { env } from "../config/env";
import { HttpError } from "./error";

/** Обложки и фото профиля лежат в UPLOAD_DIR/<папка> и раздаются по /uploads/<папка>/<файл> (app.ts) */
export const COVERS_DIR = path.resolve(env.UPLOAD_DIR, "covers");
export const AVATARS_DIR = path.resolve(env.UPLOAD_DIR, "avatars");
mkdirSync(COVERS_DIR, { recursive: true });
mkdirSync(AVATARS_DIR, { recursive: true });

const MB = 1024 * 1024;
const EXTENSIONS: Record<string, string> = { "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp" };

/** Картинки в папку dir: одна в поле «file» или несколько полей (fields); ошибки multer → понятные HttpError */
function imageUpload(dir: string, maxMb: number, what: string, fields?: string[]): RequestHandler {
  const upload = multer({
    storage: multer.diskStorage({
      destination: dir,
      // Своё имя файла: случайное, с расширением по типу - имя от пользователя в путь не попадает
      filename: (_req, file, cb) => cb(null, `${randomUUID()}${EXTENSIONS[file.mimetype]}`),
    }),
    limits: { fileSize: maxMb * MB, files: fields?.length ?? 1 },
    fileFilter: (_req, file, cb) => {
      if (EXTENSIONS[file.mimetype]) cb(null, true);
      else cb(new HttpError(400, `${what} - JPG, PNG или WebP`));
    },
  });

  const handler = fields ? upload.fields(fields.map((name) => ({ name, maxCount: 1 }))) : upload.single("file");
  return (req, res, next) => {
    handler(req, res, (err: unknown) => {
      if (err instanceof multer.MulterError) {
        const tooBig = err.code === "LIMIT_FILE_SIZE";
        return next(new HttpError(tooBig ? 413 : 400, tooBig ? `Файл больше ${maxMb} МБ` : "Не удалось загрузить файл"));
      }
      next(err);
    });
  };
}

export const uploadCover = imageUpload(COVERS_DIR, 10, "Обложка");
/**
 * Фото профиля: «file» - готовый кадр 512px, «original» (необязательно) - исходник до 1600px для перекадрирования.
 * Оба готовит фронт, лимит - с запасом.
 */
export const uploadAvatar = imageUpload(AVATARS_DIR, 10, "Фото", ["file", "original"]);
