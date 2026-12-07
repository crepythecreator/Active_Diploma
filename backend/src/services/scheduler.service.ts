import cron, { type ScheduledTask } from "node-cron";
import { LessThanOrEqual } from "typeorm";
import { AppDataSource } from "../config/data-source";
import { Event, EventStatus } from "../models/Event";
import { logInternalError } from "../middleware/error";
import { cleanupUnusedUploads } from "./uploadStorage.service";

/**
 * Завершает прошедшие мероприятия: ACTIVE, у которых наступил endsAt, → COMPLETED.
 * Неопубликованные правки таким уже не понадобятся - очищаются. Возвращает, сколько завершено.
 */
export async function completeFinishedEvents(now = new Date()): Promise<number> {
  const result = await AppDataSource.getRepository(Event).update(
    { status: EventStatus.ACTIVE, endsAt: LessThanOrEqual(now) },
    { status: EventStatus.COMPLETED, pendingChanges: null },
  );
  return result.affected ?? 0;
}

let nextCleanupAt = 0;
const run = async () => {
  await completeFinishedEvents()
    .then((count) => count > 0 && console.log(`Планировщик: завершено мероприятий - ${count}`))
    .catch((error) => logInternalError("Планировщик: не удалось завершить мероприятия", error));
  if (Date.now() < nextCleanupAt) return;
  nextCleanupAt = Date.now() + 60 * 60 * 1000;
  await Promise.all([
    cleanupUnusedUploads(),
    AppDataSource.query('DELETE FROM auth_sessions WHERE "expiresAt" <= now()'),
  ]).catch((error) => logInternalError("Планировщик: не удалось очистить файлы или сессии", error));
};

/**
 * Запуск при старте сервера: сразу (сервер мог быть выключен, когда мероприятия закончились) и раз в минуту.
 * Возвращает задачу - её останавливают при выключении.
 */
export function startScheduler(): ScheduledTask {
  void run();
  return cron.schedule("* * * * *", run, { noOverlap: true });
}
