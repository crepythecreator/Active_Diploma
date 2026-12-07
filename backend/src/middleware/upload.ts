import { randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import { open, unlink } from "node:fs/promises";
import type { RequestHandler } from "express";
import multer from "multer";
import { HttpError, logInternalError } from "./error";
import { AVATARS_DIR, COVERS_DIR, reserveUploadSpace } from "../services/uploadStorage.service";

mkdirSync(COVERS_DIR, { recursive: true });
mkdirSync(AVATARS_DIR, { recursive: true });

const MB = 1024 * 1024;
const EXTENSIONS: Record<string, string> = { "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp" };
const PNG_MAGIC = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

async function matchesImageType(file: Express.Multer.File): Promise<boolean> {
  const handle = await open(file.path, "r");
  try {
    const header = Buffer.alloc(12);
    const { bytesRead } = await handle.read(header, 0, header.length, 0);
    if (file.mimetype === "image/png") return bytesRead >= 8 && header.subarray(0, 8).equals(PNG_MAGIC);
    if (file.mimetype === "image/jpeg") return bytesRead >= 3 && header[0] === 255 && header[1] === 216 && header[2] === 255;
    return bytesRead === 12 && header.toString("ascii", 0, 4) === "RIFF" && header.toString("ascii", 8, 12) === "WEBP";
  } finally {
    await handle.close();
  }
}

/** Картинки в папку dir: одна в поле «file» или несколько полей (fields); ошибки multer → понятные HttpError */
function imageUpload(dir: string, maxMb: number, what: string, fields?: string[]): RequestHandler {
  const upload = multer({
    storage: multer.diskStorage({
      destination: dir,
      // Своё имя файла: случайное, с расширением по типу - имя от пользователя в путь не попадает
      filename: (_req, file, cb) => cb(null, `${randomUUID()}${EXTENSIONS[file.mimetype]}`),
    }),
    limits: { fileSize: maxMb * MB, files: fields?.length ?? 1, fields: fields ? 1 : 0, fieldSize: 1024 },
    fileFilter: (_req, file, cb) => {
      if (EXTENSIONS[file.mimetype]) cb(null, true);
      else cb(new HttpError(400, `${what} - JPG, PNG или WebP`));
    },
  });

  const handler = fields ? upload.fields(fields.map((name) => ({ name, maxCount: 1 }))) : upload.single("file");
  return async (req, res, next) => {
    const fileCount = fields?.length ?? 1;
    const release = await reserveUploadSpace(fileCount * maxMb * MB, fileCount);
    if (req.destroyed || res.destroyed) {
      release();
      return;
    }
    let err: unknown;
    try {
      await new Promise<void>((resolve, reject) => handler(req, res, (error: unknown) => error ? reject(error) : resolve()));
      const files = req.file ? [req.file] : Object.values(req.files ?? {}).flat();
      try {
        const valid = await Promise.all(files.map(matchesImageType));
        if (valid.includes(false)) throw new HttpError(400, `${what} — файл не соответствует формату изображения`);
      } catch (error) {
        await Promise.all(files.map((file) => unlink(file.path).catch((failure) => {
          logInternalError("Не удалось удалить отклонённую загрузку", failure);
        })));
        throw error;
      }
    } catch (error) {
      err = error;
    } finally {
      release();
    }
    if (err) {
      if (err instanceof multer.MulterError) {
        const tooBig = err.code === "LIMIT_FILE_SIZE";
        return next(new HttpError(tooBig ? 413 : 400, tooBig ? `Файл больше ${maxMb} МБ` : "Не удалось загрузить файл"));
      }
      next(err);
      return;
    }
    next();
  };
}

export const uploadCover = imageUpload(COVERS_DIR, 10, "Обложка");
/**
 * Фото профиля: «file» - готовый кадр 512px, «original» (необязательно) - исходник до 1600px для перекадрирования.
 * Оба готовит фронт, лимит - с запасом.
 */
export const uploadAvatar = imageUpload(AVATARS_DIR, 10, "Фото", ["file", "original"]);
