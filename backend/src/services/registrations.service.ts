import { In, Not, type EntityManager } from "typeorm";
import { AppDataSource } from "../config/data-source";
import { HttpError } from "../middleware/error";
import { Event, EventStatus } from "../models/Event";
import { EventRegistration, RegistrationStatus } from "../models/EventRegistration";
import { Notification, NotificationType } from "../models/Notification";
import { User } from "../models/User";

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
}

/**
 * Свои записи: посещённые и предстоящие/ожидающие отметки, новые мероприятия сверху.
 * Отменённые не показываем — студент сам отказался, в истории участия им не место.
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
  }));
}

const OCCUPYING = [RegistrationStatus.REGISTERED, RegistrationStatus.ATTENDED];

/**
 * Мероприятие под блокировкой строки (SELECT … FOR UPDATE): записи на одно мероприятие идут по очереди,
 * поэтому двое не займут последнее место одновременно. Черновик чужого — как будто его нет.
 */
async function lockEvent(manager: EntityManager, eventId: string, userId: string): Promise<Event> {
  const event = await manager
    .createQueryBuilder(Event, "e")
    .where("e.id = :eventId", { eventId })
    .setLock("pessimistic_write")
    .getOne();
  const own = event ? await manager.exists(Event, { where: { id: eventId, organizer: { id: userId } } }) : false;
  if (!event || (event.status === EventStatus.DRAFT && !own)) throw new HttpError(404, "Мероприятие не найдено");
  if (own) throw new HttpError(409, "Нельзя записаться на своё мероприятие");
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

    await manager.save(
      manager.create(Notification, {
        type: NotificationType.REGISTRATION_CONFIRMED,
        title: "Вы записаны на мероприятие",
        body: `«${event.title}»`,
        eventId,
        user: { id: userId } as User,
      }),
    );
  });
}

/** Отмена записи — только до начала мероприятия и пока посещение не отмечено */
export async function cancel(eventId: string, userId: string): Promise<void> {
  await AppDataSource.transaction(async (manager) => {
    const event = await lockEvent(manager, eventId, userId);
    const existing = await findOwn(manager, eventId, userId);
    if (!existing || existing.status === RegistrationStatus.CANCELED) throw new HttpError(409, "Вы не записаны на это мероприятие");
    if (existing.status === RegistrationStatus.ATTENDED) throw new HttpError(409, "Посещение уже отмечено — отменить нельзя");
    if (!event.startsAt || event.startsAt <= new Date()) throw new HttpError(409, "Мероприятие уже началось — отменить запись нельзя");

    existing.status = RegistrationStatus.CANCELED;
    await manager.save(existing);
  });
}
