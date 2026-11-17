import { In, Not, type EntityManager } from "typeorm";
import { AppDataSource } from "../config/data-source";
import { HttpError } from "../middleware/error";
import { Event, EventStatus, EventType } from "../models/Event";
import { EventRegistration, OCCUPYING_STATUSES, RegistrationStatus, type AttendanceStatus } from "../models/EventRegistration";
import { Notification, NotificationType } from "../models/Notification";
import { User } from "../models/User";
import { allowedRecipients } from "./notifications.service";
import { assertCanManageEvent, canManageEvent } from "./eventAccess.service";

/** Запись студента в его истории (RegistrationDto на фронте) */
export interface MyRegistrationDto {
  id: string;
  status: RegistrationStatus;
  createdAt: Date;
  event: {
    id: string;
    title: string;
    description: string;
    startsAt: Date;
    endsAt: Date;
    location: string | null;
    points: number;
  };
  /** Призовое место на этом мероприятии; null - без места */
  award: { place: number; prize: string } | null;
}

/**
 * Свои записи: посещённые и предстоящие/ожидающие отметки, новые мероприятия сверху.
 * Отменённые не показываем - студент сам отказался, в истории участия им не место.
 */
export async function listMine(userId: string): Promise<MyRegistrationDto[]> {
  const rows = await AppDataSource.getRepository(EventRegistration).find({
    where: { user: { id: userId }, status: Not(RegistrationStatus.CANCELED) },
    relations: { event: true },
    select: {
      id: true,
      status: true,
      createdAt: true,
      event: { id: true, title: true, description: true, startsAt: true, endsAt: true, location: true, points: true },
    },
    order: { event: { startsAt: "DESC" } },
  });

  // Места - одним запросом на все мероприятия студента (призы - из Event.prizes)
  const awards = (await AppDataSource.query(
    `SELECT w."eventId", w.place, e.prizes->>(w.place - 1) AS prize
     FROM event_winners w JOIN events e ON e.id = w."eventId" WHERE w."userId" = $1`,
    [userId],
  )) as { eventId: string; place: number; prize: string | null }[];
  const awardOf = new Map(awards.map((a) => [a.eventId, { place: a.place, prize: a.prize ?? "" }]));

  return rows.map((r) => ({
    id: r.id,
    status: r.status,
    createdAt: r.createdAt,
    event: {
      id: r.event.id,
      title: r.event.title,
      description: r.event.description,
      // Записи бывают только у опубликованных мероприятий, а у них даты есть всегда (CHECK в Event)
      startsAt: r.event.startsAt!,
      endsAt: r.event.endsAt!,
      location: r.event.location,
      points: r.event.points,
    },
    award: awardOf.get(r.event.id) ?? null,
  }));
}

const OCCUPYING = OCCUPYING_STATUSES;

/**
 * Мероприятие под блокировкой строки (SELECT … FOR UPDATE): записи на одно мероприятие идут по очереди,
 * поэтому двое не займут последнее место одновременно. Черновик чужого - как будто его нет.
 */
async function lockEvent(manager: EntityManager, eventId: string, userId: string): Promise<Event> {
  const event = await manager
    .createQueryBuilder(Event, "e")
    .innerJoin("e.organizer", "organizer")
    .addSelect("organizer.id")
    .where("e.id = :eventId", { eventId })
    .setLock("pessimistic_write", undefined, ["e"])
    .getOne();
  const own = event ? await canManageEvent(event, userId, manager) : false;
  if (!event || (event.status === EventStatus.DRAFT && !own)) throw new HttpError(404, "Мероприятие не найдено");
  if (own) throw new HttpError(409, "Нельзя записаться на своё мероприятие");
  if (event.type === EventType.POLL) throw new HttpError(409, "Это голосование - записываться не нужно");
  return event;
}

const findOwn = (manager: EntityManager, eventId: string, userId: string) =>
  manager.findOne(EventRegistration, { where: { event: { id: eventId }, user: { id: userId } } });

/**
 * Запись студента: мероприятие опубликовано и не началось, есть место, ещё не записан.
 * После отмены запись возвращается в REGISTERED (строка одна на пару студент × мероприятие).
 */
export async function register(eventId: string, userId: string): Promise<void> {
  await AppDataSource.transaction(async (manager) => {
    const event = await lockEvent(manager, eventId, userId);
    if (event.status !== EventStatus.ACTIVE) throw new HttpError(409, "Запись на это мероприятие закрыта");
    if (!event.startsAt || event.startsAt <= new Date()) throw new HttpError(409, "Запись закрыта: мероприятие уже началось");
    if (event.registrationDeadline && event.registrationDeadline <= new Date()) {
      throw new HttpError(409, "Запись закрыта: срок записи прошёл");
    }

    const existing = await findOwn(manager, eventId, userId);
    if (existing && existing.status !== RegistrationStatus.CANCELED) throw new HttpError(409, "Вы уже записаны");

    if (event.capacity !== null) {
      const taken = await manager.count(EventRegistration, { where: { event: { id: eventId }, status: In(OCCUPYING) } });
      if (taken >= event.capacity) throw new HttpError(409, "Мест нет");
    }

    if (existing) {
      existing.status = RegistrationStatus.REGISTERED;
      await manager.save(existing);
    } else {
      await manager.save(manager.create(EventRegistration, { event: { id: eventId }, user: { id: userId } as User }));
    }

    const [recipient] = await allowedRecipients([userId], NotificationType.REGISTRATION_CONFIRMED, manager);
    if (recipient) {
      await manager.save(
        manager.create(Notification, {
          type: NotificationType.REGISTRATION_CONFIRMED,
          title: "Вы записаны на мероприятие",
          body: `«${event.title}»`,
          eventId,
          user: { id: recipient } as User,
        }),
      );
    }
  });
}

/** Отмена записи - только до начала мероприятия и пока посещение не отмечено */
export async function cancel(eventId: string, userId: string): Promise<void> {
  await AppDataSource.transaction(async (manager) => {
    const event = await lockEvent(manager, eventId, userId);
    const existing = await findOwn(manager, eventId, userId);
    if (!existing || existing.status === RegistrationStatus.CANCELED) throw new HttpError(409, "Вы не записаны на это мероприятие");
    if (existing.status !== RegistrationStatus.REGISTERED) throw new HttpError(409, "Посещение уже отмечено - отменить нельзя");
    if (!event.startsAt || event.startsAt <= new Date()) throw new HttpError(409, "Мероприятие уже началось - отменить запись нельзя");

    existing.status = RegistrationStatus.CANCELED;
    await manager.save(existing);
  });
}

// ---------- Организатор: участники своего мероприятия ----------

/** Участник в списке организатора (EventParticipantDto на фронте) */
export interface ParticipantDto {
  userId: string;
  firstName: string;
  lastName: string;
  avatarUrl: string | null;
  email: string;
  course: number | null;
  groupName: string | null;
  status: RegistrationStatus;
  registeredAt: Date;
}

/** За сколько до начала открывается отметка посещения */
export const ATTENDANCE_OPENS_BEFORE_MS = 10 * 60 * 1000;

const toParticipant = (r: EventRegistration): ParticipantDto => ({
  userId: r.user.id,
  firstName: r.user.firstName,
  lastName: r.user.lastName,
  avatarUrl: r.user.avatarUrl,
  email: r.user.email,
  course: r.user.studentProfile?.course ?? null,
  groupName: r.user.studentProfile?.groupName ?? null,
  status: r.status,
  registeredAt: r.createdAt,
});

/** Своё мероприятие организатора; чужое и несуществующее - «не найдено» */
async function ownEvent(manager: EntityManager, eventId: string, organizerId: string): Promise<Event> {
  const event = await manager.findOne(Event, { where: { id: eventId }, relations: { organizer: true } });
  await assertCanManageEvent(event, organizerId, manager);
  if (!event) throw new HttpError(404, "Мероприятие не найдено");
  return event;
}

/** Записавшиеся и посетившие (без отменивших), по фамилии */
export async function listParticipants(eventId: string, organizerId: string): Promise<ParticipantDto[]> {
  await ownEvent(AppDataSource.manager, eventId, organizerId);
  const rows = await AppDataSource.getRepository(EventRegistration).find({
    where: { event: { id: eventId }, status: In(OCCUPYING) },
    relations: { user: { studentProfile: true } },
    order: { user: { lastName: "ASC", firstName: "ASC" } },
  });
  return rows.map(toParticipant);
}

/** Отметка открыта: мероприятие опубликовано и до начала меньше 10 минут (или уже началось/прошло) */
function assertAttendanceOpen(event: Event): void {
  if (event.status === EventStatus.DRAFT || !event.startsAt) throw new HttpError(409, "Мероприятие ещё не опубликовано");
  if (Date.now() < event.startsAt.getTime() - ATTENDANCE_OPENS_BEFORE_MS) {
    throw new HttpError(409, "Отметка откроется за 10 минут до начала");
  }
}

/**
 * Ставит статус посещения нескольким участникам в транзакции: пришёл (ATTENDED), не пришёл (MISSED) или
 * без отметки (REGISTERED). Переход в ATTENDED начисляет Event.points (и запоминает в pointsAwarded), уход из ATTENDED -
 * снимает ровно начисленное (не ниже 0). Строки записей блокируются - повторное нажатие не начислит дважды;
 * у кого статус уже такой - ничего не меняется. Не записан (или отменил) хоть один - 404, ничего не сохраняется.
 */
async function applyAttendance(
  manager: EntityManager,
  event: Event,
  userIds: string[],
  status: AttendanceStatus,
): Promise<ParticipantDto[]> {
  const rows = await manager
    .createQueryBuilder(EventRegistration, "r")
    .where('r."eventId" = :eventId AND r."userId" IN (:...userIds)', { eventId: event.id, userIds })
    .andWhere("r.status != :canceled", { canceled: RegistrationStatus.CANCELED })
    .setLock("pessimistic_write")
    .getMany();
  if (rows.length !== new Set(userIds).size) {
    throw new HttpError(404, userIds.length > 1 ? "Не все студенты записаны на это мероприятие" : "Студент не записан на это мероприятие");
  }

  const changed = rows.filter((r) => r.status !== status);
  // Баллы меняются только у тех, кто попадает в ATTENDED (+ Event.points) или уходит из него (− начисленное
  // этой записи); MISSED ↔ REGISTERED - без баллов
  const leaving = changed.filter((r) => r.status === RegistrationStatus.ATTENDED);
  const entering = status === RegistrationStatus.ATTENDED ? changed : [];

  if (leaving.length > 0) {
    // Не пришёл - не призёр: снятая отметка посещения убирает и место
    await manager.query(
      `DELETE FROM event_winners w USING event_registrations r
       WHERE r.id = ANY($1) AND w."eventId" = r."eventId" AND w."userId" = r."userId"`,
      [leaving.map((r) => r.id)],
    );
    // Сначала баллы (по ещё не обнулённому pointsAwarded), потом сама запись; не ниже 0 - на случай ручной правки
    await manager.query(
      `UPDATE student_profiles sp SET points = GREATEST(0, sp.points - r."pointsAwarded")
       FROM event_registrations r WHERE r.id = ANY($1) AND sp."userId" = r."userId"`,
      [leaving.map((r) => r.id)],
    );
    await manager.update(EventRegistration, { id: In(leaving.map((r) => r.id)) }, { status, pointsAwarded: 0 });
  }
  if (entering.length > 0) {
    if (event.points > 0) {
      await manager.query(
        `UPDATE student_profiles sp SET points = sp.points + $2
         FROM event_registrations r WHERE r.id = ANY($1) AND sp."userId" = r."userId"`,
        [entering.map((r) => r.id), event.points],
      );
    }
    await manager.update(EventRegistration, { id: In(entering.map((r) => r.id)) }, { status, pointsAwarded: event.points });
  }
  const rest = changed.filter((r) => !leaving.includes(r) && !entering.includes(r));
  if (rest.length > 0) await manager.update(EventRegistration, { id: In(rest.map((r) => r.id)) }, { status });

  const updated = await manager.find(EventRegistration, {
    where: { id: In(rows.map((r) => r.id)) },
    relations: { user: { studentProfile: true } },
    order: { user: { lastName: "ASC", firstName: "ASC" } },
  });
  return updated.map(toParticipant);
}

/**
 * Отметка посещения одного участника: пришёл (начисляет баллы), не пришёл или снять отметку
 * (исправление ошибки организатора - баллы возвращаются). Открыта за 10 минут до начала и позже, в том числе после завершения.
 */
export async function setAttendance(
  eventId: string,
  userId: string,
  organizerId: string,
  status: AttendanceStatus,
): Promise<ParticipantDto> {
  return AppDataSource.transaction(async (manager) => {
    const event = await ownEvent(manager, eventId, organizerId);
    assertAttendanceOpen(event);
    const [participant] = await applyAttendance(manager, event, [userId], status);
    return participant;
  });
}

/** Массовая отметка («Отметить всех», выбранных) - те же правила, что у одной, одной транзакцией */
export async function setAttendanceMany(
  eventId: string,
  userIds: string[],
  organizerId: string,
  status: AttendanceStatus,
): Promise<ParticipantDto[]> {
  return AppDataSource.transaction(async (manager) => {
    const event = await ownEvent(manager, eventId, organizerId);
    assertAttendanceOpen(event);
    return applyAttendance(manager, event, userIds, status);
  });
}
