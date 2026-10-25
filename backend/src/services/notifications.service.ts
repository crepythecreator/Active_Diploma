import { In } from "typeorm";
import { AppDataSource } from "../config/data-source";
import { HttpError } from "../middleware/error";
import { Event, EventStatus } from "../models/Event";
import { EventRegistration, RegistrationStatus } from "../models/EventRegistration";
import { Notification, NotificationType } from "../models/Notification";
import type { User } from "../models/User";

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

/** Сколько последних уведомлений отдаём: колокольчик и страница «Уведомления» делят один запрос, фильтры — на клиенте */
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

/** Свои уведомления, новые сверху */
export async function listMine(userId: string): Promise<NotificationDto[]> {
  const list = await notifications().find({
    where: { user: { id: userId } },
    order: { createdAt: "DESC" },
    take: LIST_LIMIT,
  });
  return list.map(toDto);
}

/** Прочитать одно своё; чужое — «не найдено» */
export async function markRead(id: string, userId: string): Promise<void> {
  const result = await notifications().update({ id, user: { id: userId } }, { isRead: true });
  if (!result.affected) throw new HttpError(404, "Уведомление не найдено");
}

export async function markAllRead(userId: string): Promise<void> {
  await notifications().update({ user: { id: userId }, isRead: false }, { isRead: true });
}

/**
 * Сообщение организатора всем участникам своего мероприятия (записанным и посетившим) — уведомлением на сайте.
 * Возвращает, скольким отправлено. Черновик — 409: участников у него нет.
 */
export async function notifyParticipants(eventId: string, organizerId: string, message: string): Promise<{ sent: number }> {
  const event = await AppDataSource.getRepository(Event).findOne({ where: { id: eventId, organizer: { id: organizerId } } });
  if (!event) throw new HttpError(404, "Мероприятие не найдено");
  if (event.status === EventStatus.DRAFT) throw new HttpError(409, "Черновик ещё не опубликован — участников нет");

  const participants = await AppDataSource.getRepository(EventRegistration).find({
    where: { event: { id: eventId }, status: In([RegistrationStatus.REGISTERED, RegistrationStatus.ATTENDED]) },
    relations: { user: true },
    select: { id: true, user: { id: true } },
  });
  if (participants.length === 0) throw new HttpError(409, "На мероприятие пока никто не записался");

  await notifications().insert(
    participants.map((r) => ({
      type: NotificationType.ORGANIZER_MESSAGE,
      title: `Сообщение организатора · ${event.title}`.slice(0, 255),
      body: message,
      eventId,
      user: { id: r.user.id } as User,
    })),
  );
  return { sent: participants.length };
}
