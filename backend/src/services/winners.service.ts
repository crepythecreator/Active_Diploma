import { In, type EntityManager } from "typeorm";
import { AppDataSource } from "../config/data-source";
import { HttpError } from "../middleware/error";
import { Event, EventStatus } from "../models/Event";
import { EventRegistration, RegistrationStatus } from "../models/EventRegistration";
import { EventWinner } from "../models/EventWinner";
import { Notification, NotificationType } from "../models/Notification";
import type { PrizesInput, WinnersInput } from "../validators/events.schema";
import { allowedRecipients } from "./notifications.service";
import { assertCanManageEvent } from "./eventAccess.service";

/** Призёр в ответах API */
export interface WinnerDto {
  userId: string;
  firstName: string;
  lastName: string;
  avatarUrl: string | null;
  groupName: string | null;
  course: number | null;
}

/** Место с призом и призёрами; prize - из Event.prizes */
export interface PlaceDto {
  place: number;
  prize: string;
  winners: WinnerDto[];
}

/** Места мероприятия по призам: у каждого - приз и призёры (по фамилии); место без приза не бывает */
export async function placesOf(event: Pick<Event, "id" | "prizes">, manager: EntityManager = AppDataSource.manager): Promise<PlaceDto[]> {
  const prizes = event.prizes ?? [];
  if (prizes.length === 0) return [];
  const rows = await manager.find(EventWinner, {
    where: { event: { id: event.id } },
    relations: { user: { studentProfile: true } },
    order: { place: "ASC", user: { lastName: "ASC", firstName: "ASC" } },
  });
  return prizes.map((prize, i) => ({
    place: i + 1,
    prize,
    winners: rows
      .filter((w) => w.place === i + 1)
      .map(({ user }) => ({
        userId: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        avatarUrl: user.avatarUrl,
        groupName: user.studentProfile?.groupName ?? null,
        course: user.studentProfile?.course ?? null,
      })),
  }));
}

/** Самое дальнее занятое место (0 - призёров нет): меньше призов, чем это место, оставить нельзя */
export async function maxWinnerPlace(eventId: string, manager = AppDataSource.manager): Promise<number> {
  const [row] = (await manager.query(`SELECT coalesce(max(place), 0)::int AS place FROM event_winners WHERE "eventId" = $1`, [
    eventId,
  ])) as { place: number }[];
  return row.place;
}

/**
 * Призёры своего мероприятия - целиком (замена прежнего списка). Можно после начала мероприятия, только на места
 * с призом и только тем, кто пришёл (ATTENDED); у студента - одно место. Новым призёрам (и сменившим место) -
 * уведомление PRIZE_AWARDED. Ответ - места с призёрами.
 */
export async function setWinners(eventId: string, { winners }: WinnersInput, organizerId: string): Promise<PlaceDto[]> {
  return AppDataSource.transaction(async (manager) => {
    // Блокировка мероприятия: два одновременных сохранения не перемешают списки
    const event = await manager
      .createQueryBuilder(Event, "e")
      .innerJoin("e.organizer", "o")
      .addSelect("o.id")
      .where("e.id = :eventId", { eventId })
      .setLock("pessimistic_write", undefined, ["e"])
      .getOne();
    await assertCanManageEvent(event, organizerId, manager);
    if (!event) throw new HttpError(404, "Мероприятие не найдено");
    if (event.status === EventStatus.DRAFT || !event.startsAt || event.startsAt > new Date()) {
      throw new HttpError(409, "Призёров можно отметить после начала мероприятия");
    }
    const prizes = event.prizes ?? [];
    if (prizes.length === 0) throw new HttpError(409, "У мероприятия нет призовых мест");

    const userIds = winners.map((w) => w.userId);
    if (new Set(userIds).size !== userIds.length) throw new HttpError(400, "У студента может быть только одно место");
    const outOfPrizes = winners.find((w) => w.place > prizes.length);
    if (outOfPrizes) throw new HttpError(400, `Приза за ${outOfPrizes.place} место нет`);

    if (userIds.length > 0) {
      const attended = await manager.count(EventRegistration, {
        where: { event: { id: eventId }, user: { id: In(userIds) }, status: RegistrationStatus.ATTENDED },
      });
      if (attended !== userIds.length) throw new HttpError(400, "Призёром может быть только тот, кто пришёл на мероприятие");
    }

    const before = await manager.find(EventWinner, { where: { event: { id: eventId } }, relations: { user: true } });
    const placeBefore = new Map(before.map((w) => [w.user.id, w.place]));
    await manager.delete(EventWinner, { event: { id: eventId } });
    if (winners.length > 0) {
      await manager.insert(
        EventWinner,
        winners.map((w) => ({ event: { id: eventId }, user: { id: w.userId }, place: w.place })),
      );
    }

    // Уведомление - только тем, у кого место новое (повторное сохранение того же списка не шлёт повторно)
    const awarded = winners.filter((w) => placeBefore.get(w.userId) !== w.place);
    const recipients = new Set(await allowedRecipients(awarded.map((w) => w.userId), NotificationType.PRIZE_AWARDED, manager));
    const notifications = awarded
      .filter((w) => recipients.has(w.userId))
      .map((w) => ({
        type: NotificationType.PRIZE_AWARDED,
        title: `${w.place} место · ${event.title}`.slice(0, 255),
        body: `Поздравляем! Ваш приз: ${prizes[w.place - 1]}`,
        eventId,
        user: { id: w.userId },
      }));
    if (notifications.length > 0) await manager.insert(Notification, notifications);

    return placesOf(event, manager);
  });
}

/**
 * Призы своего мероприятия отдельно от редактора: и у завершённого (призы часто решают уже после). Мест - не меньше,
 * чем занято призёрами. Черновик и опубликованное до завершения правят призы в редакторе вместе с остальным.
 * Ответ - места с призёрами.
 */
export async function setPrizes(eventId: string, { prizes }: PrizesInput, organizerId: string): Promise<PlaceDto[]> {
  const repo = AppDataSource.getRepository(Event);
  const event = await repo.findOne({ where: { id: eventId }, relations: { organizer: true } });
  await assertCanManageEvent(event, organizerId);
  if (!event) throw new HttpError(404, "Мероприятие не найдено");
  if (event.status === EventStatus.DRAFT) throw new HttpError(409, "У черновика призы задаются в редакторе");
  const taken = await maxWinnerPlace(eventId);
  if (prizes.length < taken) {
    throw new HttpError(400, "Проверьте данные формы", { prizes: `Уже есть призёры за ${taken} место - сначала уберите их` });
  }
  await repo.update(eventId, { prizes });
  return placesOf({ id: eventId, prizes });
}
