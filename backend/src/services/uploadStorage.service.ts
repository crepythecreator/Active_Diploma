import { lstat, opendir, unlink } from "node:fs/promises";
import path from "node:path";
import type { EntityManager } from "typeorm";
import { AppDataSource } from "../config/data-source";
import { env } from "../config/env";
import { HttpError } from "../middleware/error";

export const COVERS_DIR = path.resolve(env.UPLOAD_DIR, "covers");
export const AVATARS_DIR = path.resolve(env.UPLOAD_DIR, "avatars");
export const UPLOAD_IMAGE_NAME = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}\.(?:jpg|png|webp)$/i;

const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_FILES = 20_000;
const MAX_CONCURRENT_UPLOADS = 4;
let reservedBytes = 0;
let reservedFiles = 0;
let activeUploads = 0;
let scanQueue = Promise.resolve();

async function* uploadFiles() {
  for (const dir of [COVERS_DIR, AVATARS_DIR]) {
    const folder = await opendir(dir);
    for await (const entry of folder) {
      if (!entry.isFile()) continue;
      const fullPath = path.join(dir, entry.name);
      const stats = await lstat(fullPath).catch((error: NodeJS.ErrnoException) => {
        if (error.code !== "ENOENT") throw error;
      });
      if (stats?.isFile()) yield { dir, name: entry.name, fullPath, stats };
    }
  }
}

/** Production runs one backend process. Reserve the whole request budget before writing. */
export async function reserveUploadSpace(bytes: number, files: number): Promise<() => void> {
  if (activeUploads >= MAX_CONCURRENT_UPLOADS) {
    throw new HttpError(429, "Слишком много одновременных загрузок. Попробуйте позже.");
  }
  activeUploads++;
  reservedBytes += bytes;
  reservedFiles += files;
  const release = () => {
    activeUploads--;
    reservedBytes -= bytes;
    reservedFiles -= files;
  };
  const previousScan = scanQueue;
  let finishScan!: () => void;
  scanQueue = new Promise((resolve) => { finishScan = resolve; });
  await previousScan;
  try {
    const bytesToReserve = reservedBytes;
    const filesToReserve = reservedFiles;
    let usedBytes = 0;
    let usedFiles = 0;
    for await (const { stats } of uploadFiles()) {
      usedBytes += stats.size;
      usedFiles++;
    }
    if (usedBytes + bytesToReserve > env.UPLOAD_QUOTA_MB * 1024 * 1024 || usedFiles + filesToReserve > MAX_FILES) {
      throw new HttpError(507, "Хранилище загрузок заполнено.");
    }
    return release;
  } catch (error) {
    release();
    throw error;
  } finally {
    finishScan();
  }
}

function lockCoverReferences(manager: EntityManager) {
  return manager.query("SELECT pg_advisory_xact_lock(74156301)");
}

/** Ссылка на новую обложку фиксируется в той же транзакции, что и запись события. */
export async function assertCoverAvailable(manager: EntityManager, url: string): Promise<void> {
  const name = url.slice("/uploads/covers/".length);
  if (!url.startsWith("/uploads/covers/") || !UPLOAD_IMAGE_NAME.test(name)) {
    throw new HttpError(400, "Загрузите обложку заново", { coverUrl: "Недопустимый файл" });
  }
  await lockCoverReferences(manager);
  const stats = await lstat(path.join(COVERS_DIR, name)).catch((error: NodeJS.ErrnoException) => {
    if (error.code !== "ENOENT") throw error;
  });
  if (!stats?.isFile()) {
    throw new HttpError(400, "Загрузите обложку заново", { coverUrl: "Файл больше недоступен" });
  }
}

/** Старые файлы без ссылок можно удалить даже после прерванной загрузки или перезапуска. */
export async function cleanupUnusedUploads(now = Date.now()): Promise<void> {
  const candidates = [];
  for await (const file of uploadFiles()) {
    if (file.stats.mtimeMs < now - DAY_MS && UPLOAD_IMAGE_NAME.test(file.name)) candidates.push(file);
  }
  if (!candidates.length) return;

  // Работаем небольшими пакетами: не держим транзакцию на весь каталог.
  for (let offset = 0; offset < candidates.length; offset += 100) {
    const batch = candidates.slice(offset, offset + 100);
    const urls = batch.map(({ dir, name }) => `/uploads/${dir === COVERS_DIR ? "covers" : "avatars"}/${name}`);
    await AppDataSource.transaction(async (manager) => {
      await lockCoverReferences(manager);
      const rows: { url: string }[] = await manager.query(
        `SELECT "coverUrl" AS url FROM events WHERE "coverUrl" = ANY($1)
         UNION SELECT "pendingChanges" ->> 'coverUrl' FROM events WHERE "pendingChanges" ->> 'coverUrl' = ANY($1)
         UNION SELECT "avatarUrl" FROM users WHERE "avatarUrl" = ANY($1)
         UNION SELECT "avatarOriginalUrl" FROM users WHERE "avatarOriginalUrl" = ANY($1)`,
        [urls],
      );
      const referenced = new Set(rows.map(({ url }) => url));
      await Promise.all(batch.filter((_, index) => !referenced.has(urls[index]))
        .map(({ fullPath }) => unlink(fullPath).catch((error: NodeJS.ErrnoException) => {
          if (error.code !== "ENOENT") throw error;
        })));
    });
  }
}
