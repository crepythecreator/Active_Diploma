import type { EntityManager } from "typeorm";
import { AppDataSource } from "../config/data-source";
import { HttpError } from "../middleware/error";
import { Event } from "../models/Event";
import { EventEditor } from "../models/EventEditor";

/** Может ли пользователь совместно редактировать и вести мероприятие. */
export async function canManageEvent(
  event: Pick<Event, "id" | "organizer">,
  userId: string,
  manager: EntityManager = AppDataSource.manager,
): Promise<boolean> {
  if (event.organizer.id === userId) return true;
  return manager.exists(EventEditor, { where: { event: { id: event.id }, user: { id: userId } } });
}

/** То же для набора событий — одним запросом; возвращает id доступных событий. */
export async function manageableEventIds(
  list: Pick<Event, "id" | "organizer">[],
  userId: string,
  manager: EntityManager = AppDataSource.manager,
): Promise<Set<string>> {
  const result = new Set(list.filter((event) => event.organizer.id === userId).map((event) => event.id));
  const remaining = list.filter((event) => !result.has(event.id)).map((event) => event.id);
  if (remaining.length === 0) return result;
  const rows = await manager
    .createQueryBuilder(EventEditor, "editor")
    .innerJoin("editor.event", "event")
    .select("event.id", "eventId")
    .where("event.id IN (:...eventIds)", { eventIds: remaining })
    .andWhere('editor."userId" = :userId', { userId })
    .getRawMany<{ eventId: string }>();
  rows.forEach((row) => result.add(row.eventId));
  return result;
}

/** Скрывает отсутствие прав так же, как отсутствие самого мероприятия. */
export async function assertCanManageEvent(
  event: Pick<Event, "id" | "organizer"> | null,
  userId: string,
  manager: EntityManager = AppDataSource.manager,
): Promise<void> {
  if (!event || !(await canManageEvent(event, userId, manager))) throw new HttpError(404, "Мероприятие не найдено");
}
