import { In } from "typeorm";
import { AppDataSource } from "../config/data-source";
import { HttpError } from "../middleware/error";
import { Event, EventStatus, type EventProgramItem } from "../models/Event";
import { EventRegistration, RegistrationStatus } from "../models/EventRegistration";
import type { EventsQuery } from "../validators/events.schema";

/** Мероприятие в ответах API (EventDto на фронте) */
export interface EventDto {
  id: string;
  title: string;
  description: string;
  location: string | null;
  format: Event["format"];
  onlineUrl: string | null;
  coverUrl: string | null;
  startsAt: Date;
  endsAt: Date;
  points: number;
  capacity: number | null;
  status: EventStatus;
  category: { id: string; name: string };
  organizer: { id: string; firstName: string; lastName: string; department?: string | null; email?: string };
  /** Заняли место: REGISTERED + ATTENDED (отменившие не считаются) */
  registeredCount: number;
  /** Запись текущего пользователя; null — не записан */
  myRegistrationStatus: RegistrationStatus | null;
  // Подробности — только в GET /events/:id
  tagline?: string | null;
  locationDetails?: string | null;
  program?: EventProgramItem[];
  requirements?: string | null;
}

/** Сколько мероприятий отдаём за раз: за месяц обычно десятки; если станут сотни — нужна пагинация */
const LIST_LIMIT = 500;

const OCCUPYING = [RegistrationStatus.REGISTERED, RegistrationStatus.ATTENDED];

const events = () => AppDataSource.getRepository(Event);
const registrations = () => AppDataSource.getRepository(EventRegistration);

/** Экранирование % и _ для ILIKE: «100%» ищется буквально */
const likePattern = (text: string) => `%${text.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;

/** Занятые места и запись текущего пользователя — двумя запросами на весь список */
async function registrationInfo(eventIds: string[], userId: string) {
  const counts = new Map<string, number>();
  const mine = new Map<string, RegistrationStatus>();
  if (eventIds.length === 0) return { counts, mine };

  const rows = await registrations()
    .createQueryBuilder("r")
    .select('r."eventId"', "eventId")
    .addSelect("COUNT(*)::int", "count")
    .where('r."eventId" IN (:...eventIds)', { eventIds })
    .andWhere("r.status IN (:...occupying)", { occupying: OCCUPYING })
    .groupBy('r."eventId"')
    .getRawMany<{ eventId: string; count: number }>();
  for (const row of rows) counts.set(row.eventId, row.count);

  const own = await registrations().find({
    where: { user: { id: userId }, event: { id: In(eventIds) } },
    relations: { event: true },
    select: { id: true, status: true, event: { id: true } },
  });
  for (const r of own) mine.set(r.event.id, r.status);

  return { counts, mine };
}

function toEventDto(
  event: Event,
  info: { counts: Map<string, number>; mine: Map<string, RegistrationStatus> },
  withDetails: boolean,
): EventDto {
  const dto: EventDto = {
    id: event.id,
    title: event.title,
    description: event.description,
    location: event.location,
    format: event.format,
    onlineUrl: event.onlineUrl,
    coverUrl: event.coverUrl,
    startsAt: event.startsAt,
    endsAt: event.endsAt,
    points: event.points,
    capacity: event.capacity,
    status: event.status,
    category: { id: event.category.id, name: event.category.name },
    organizer: { id: event.organizer.id, firstName: event.organizer.firstName, lastName: event.organizer.lastName },
    registeredCount: info.counts.get(event.id) ?? 0,
    myRegistrationStatus: info.mine.get(event.id) ?? null,
  };
  if (!withDetails) return dto;
  return {
    ...dto,
    organizer: { ...dto.organizer, department: event.organizer.organizerProfile?.department ?? null, email: event.organizer.email },
    tagline: event.tagline,
    locationDetails: event.locationDetails,
    program: event.program,
    requirements: event.requirements,
  };
}

/** Доска: только опубликованные (ACTIVE), фильтры по дате начала, категории, формату и тексту */
export async function listEvents(query: EventsQuery, userId: string): Promise<EventDto[]> {
  const qb = events()
    .createQueryBuilder("e")
    .innerJoinAndSelect("e.category", "c")
    .innerJoin("e.organizer", "o")
    .addSelect(["o.id", "o.firstName", "o.lastName"])
    .where("e.status = :status", { status: EventStatus.ACTIVE });

  if (query.dateFrom) qb.andWhere('e."startsAt" >= :dateFrom', { dateFrom: query.dateFrom });
  if (query.dateTo) qb.andWhere('e."startsAt" < :dateTo', { dateTo: query.dateTo });
  if (query.categoryId) qb.andWhere("c.id = :categoryId", { categoryId: query.categoryId });
  if (query.format) qb.andWhere("e.format = :format", { format: query.format });
  if (query.q) {
    qb.andWhere("(e.title ILIKE :q OR e.description ILIKE :q OR e.location ILIKE :q)", { q: likePattern(query.q) });
  }

  // Join-ы только «многие к одному» (строка на мероприятие) — хватает limit, без подзапроса take()
  const direction = query.sort === "date_desc" ? "DESC" : "ASC";
  const list = await qb.orderBy("e.startsAt", direction).addOrderBy("e.id", "ASC").limit(LIST_LIMIT).getMany();

  const info = await registrationInfo(list.map((e) => e.id), userId);
  return list.map((e) => toEventDto(e, info, false));
}

/**
 * Одно мероприятие со всеми подробностями. Черновик (DRAFT) виден только его организатору —
 * остальным «не найдено», чтобы не раскрывать, что такое мероприятие есть.
 */
export async function getEvent(id: string, userId: string): Promise<EventDto> {
  const event = await events()
    .createQueryBuilder("e")
    .innerJoinAndSelect("e.category", "c")
    .innerJoin("e.organizer", "o")
    .addSelect(["o.id", "o.firstName", "o.lastName", "o.email"])
    .leftJoinAndSelect("o.organizerProfile", "op")
    .where("e.id = :id", { id })
    .getOne();

  if (!event || (event.status === EventStatus.DRAFT && event.organizer.id !== userId)) {
    throw new HttpError(404, "Мероприятие не найдено");
  }
  return toEventDto(event, await registrationInfo([event.id], userId), true);
}
