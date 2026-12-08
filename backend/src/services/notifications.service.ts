import { In, Not, type EntityManager } from "typeorm";
import { AppDataSource } from "../config/data-source";
import { topicOf } from "../config/notificationTopics";
import { HttpError } from "../middleware/error";
import { Event, EventStatus } from "../models/Event";
import { EventRegistration, OCCUPYING_STATUSES } from "../models/EventRegistration";
import { Notification, NotificationType } from "../models/Notification";
import { Role, User } from "../models/User";
import { assertCanManageEvent } from "./eventAccess.service";

/** Уведомление в ответах API (AppNotification на фронте) */
export interface NotificationDto {
  id: string;
  type: NotificationType;
  title: string;
  body: string | null;
  eventId: string | null;
  isRead: boolean;
  createdAt: Date;
}

/** Сколько последних уведомлений отдаём: колокольчик и страница «Уведомления» делят один запрос, фильтры - на клиенте */
const LIST_LIMIT = 100;

const notifications = () => AppDataSource.getRepository(Notification);

const toDto = (n: Notification): NotificationDto => ({
  id: n.id,
  type: n.type,
  title: n.title,
  body: n.body,
  eventId: n.eventId,
  isRead: n.isRead,
  createdAt: n.createdAt,
});

/**
 * Кому из списка можно отправить уведомление этого типа: тот, кто отключил раздел в настройках, его не получает.
 * Уведомления без раздела (об аккаунте) получают все.
 */
export async function allowedRecipients(
  userIds: string[],
  type: NotificationType,
  manager: EntityManager = AppDataSource.manager,
): Promise<string[]> {
  const topic = topicOf(type);
  if (!topic || userIds.length === 0) return userIds;
  const muted = await manager
    .createQueryBuilder(User, "u")
    .select("u.id", "id")
    .where("u.id IN (:...userIds)", { userIds })
    .andWhere(`(u."notificationSettings" ->> :topic) = 'false'`, { topic })
    .getRawMany<{ id: string }>();
  const mutedIds = new Set(muted.map((u) => u.id));
  return userIds.filter((id) => !mutedIds.has(id));
}

/** Свои уведомления, новые сверху */
export async function listMine(userId: string, isAdmin: boolean): Promise<NotificationDto[]> {
  const list = await notifications().find({
    where: { user: { id: userId }, ...(!isAdmin && { type: Not(NotificationType.PROBLEM_REPORTED) }) },
    order: { createdAt: "DESC" },
    take: LIST_LIMIT,
  });
  return list.map(toDto);
}

export async function reportProblem(userId: string, message: string): Promise<void> {
  await AppDataSource.transaction(async (manager) => {
    const sender = await manager.findOneBy(User, { id: userId, isBlocked: false });
    if (!sender) throw new HttpError(401, "Нужно войти");

    const admins = await manager.createQueryBuilder(User, "admin")
      .select("admin.id")
      .where(":role = ANY(admin.roles) AND NOT admin.isBlocked", { role: Role.ADMIN })
      .orderBy("admin.id")
      .setLock("pessimistic_read")
      .getMany();
    if (admins.length === 0) throw new HttpError(503, "Сейчас нет доступных администраторов. Попробуйте позже.");

    await manager.insert(Notification, admins.map(({ id }) => ({
      type: NotificationType.PROBLEM_REPORTED,
      title: "Сообщение о проблеме",
      body: `От ${sender.firstName} ${sender.lastName} (@${sender.login})\n\n${message}`,
      user: { id },
    })));
  });
}

/** Прочитать одно своё; чужое - «не найдено» */
export async function markRead(id: string, userId: string): Promise<void> {
  const result = await notifications().update({ id, user: { id: userId } }, { isRead: true });
  if (!result.affected) throw new HttpError(404, "Уведомление не найдено");
}

export async function markAllRead(userId: string): Promise<void> {
  await notifications().update({ user: { id: userId }, isRead: false }, { isRead: true });
}

/**
 * Сообщение организатора всем участникам своего мероприятия (записанным и посетившим) - уведомлением на сайте.
 * Возвращает, скольким отправлено (без тех, кто отключил сообщения организаторов). Черновик - 409: участников у него нет.
 */
export async function notifyParticipants(eventId: string, organizerId: string, message: string): Promise<{ sent: number }> {
  const event = await AppDataSource.getRepository(Event).findOne({ where: { id: eventId }, relations: { organizer: true } });
  await assertCanManageEvent(event, organizerId);
  if (!event) throw new HttpError(404, "Мероприятие не найдено");
  if (event.status === EventStatus.DRAFT) throw new HttpError(409, "Черновик ещё не опубликован - участников нет");

  const participants = await AppDataSource.getRepository(EventRegistration).find({
    where: { event: { id: eventId }, status: In(OCCUPYING_STATUSES) },
    relations: { user: true },
    select: { id: true, user: { id: true } },
  });
  if (participants.length === 0) throw new HttpError(409, "На мероприятие пока никто не записался");

  const recipients = await allowedRecipients(
    participants.map((r) => r.user.id),
    NotificationType.ORGANIZER_MESSAGE,
  );
  if (recipients.length > 0) {
    await notifications().insert(
      recipients.map((id) => ({
        type: NotificationType.ORGANIZER_MESSAGE,
        title: `Сообщение организатора · ${event.title}`.slice(0, 255),
        body: message,
        eventId,
        user: { id },
      })),
    );
  }
  return { sent: recipients.length };
}
