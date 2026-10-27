import { In } from "typeorm";
import { AppDataSource } from "../config/data-source";
import { HttpError } from "../middleware/error";
import { Category } from "../models/Category";
import { Event, EventFormat, EventStatus, type EventKind, type EventProgramItem } from "../models/Event";
import { EventRegistration, OCCUPYING_STATUSES, RegistrationStatus } from "../models/EventRegistration";
import { Notification, NotificationType } from "../models/Notification";
import type { CreateEventInput, EventsQuery, MyEventsQuery, UpdateEventInput } from "../validators/events.schema";
import { allowedRecipients } from "./notifications.service";

/** Мероприятие в ответах API (EventDto на фронте) */
export interface EventDto {
  id: string;
  title: string;
  description: string;
  location: string | null;
  kind: EventKind | null;
  format: Event["format"];
  onlineUrl: string | null;
  coverUrl: string | null;
  /** null - только у черновика, у опубликованных даты есть всегда */
  startsAt: Date | null;
  endsAt: Date | null;
  points: number;
  capacity: number | null;
  /** До какого момента запись; null - до начала */
  registrationDeadline: Date | null;
  /** Рубли; 0 - бесплатно */
  price: number;
  status: EventStatus;
  updatedAt: Date;
  category: { id: string; name: string };
  organizer: { id: string; firstName: string; lastName: string; department?: string | null; email?: string };
  /** Заняли место: REGISTERED + ATTENDED + MISSED (отменившие не считаются) */
  registeredCount: number;
  /** Запись текущего пользователя; null - не записан */
  myRegistrationStatus: RegistrationStatus | null;
  /** Неопубликованные правки - только своему организатору в GET /events/:id */
  pendingChanges?: Record<string, unknown> | null;
  /** Посещение отмечено (ATTENDED) - только в GET /events/mine (явка в профиле организатора) */
  attendedCount?: number;
  /** Сколько отменили запись - только своему организатору в GET /events/:id (для итогов) */
  canceledCount?: number;
  /** Скольким записавшимся ушло уведомление об изменениях - только в ответе PATCH /events/:id */
  notifiedCount?: number;
  // Подробности - только в GET /events/:id
  tagline?: string | null;
  locationDetails?: string | null;
  program?: EventProgramItem[];
  requirements?: string | null;
}

/** Сколько мероприятий отдаём за раз: за месяц обычно десятки; если станут сотни - нужна пагинация */
const LIST_LIMIT = 500;

const OCCUPYING = OCCUPYING_STATUSES;

const events = () => AppDataSource.getRepository(Event);
const registrations = () => AppDataSource.getRepository(EventRegistration);

/** Экранирование % и _ для ILIKE: «100%» ищется буквально */
const likePattern = (text: string) => `%${text.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;

/** Занятые места и запись текущего пользователя - двумя запросами на весь список */
async function registrationInfo(eventIds: string[], userId: string) {
  const counts = new Map<string, number>();
  const attended = new Map<string, number>();
  const mine = new Map<string, RegistrationStatus>();
  if (eventIds.length === 0) return { counts, attended, mine };

  const rows = await registrations()
    .createQueryBuilder("r")
    .select('r."eventId"', "eventId")
    .addSelect("COUNT(*)::int", "count")
    .addSelect("COUNT(*) FILTER (WHERE r.status = :attendedStatus)::int", "attended")
    .where('r."eventId" IN (:...eventIds)', { eventIds })
    .andWhere("r.status IN (:...occupying)", { occupying: OCCUPYING })
    .setParameter("attendedStatus", RegistrationStatus.ATTENDED)
    .groupBy('r."eventId"')
    .getRawMany<{ eventId: string; count: number; attended: number }>();
  for (const row of rows) {
    counts.set(row.eventId, row.count);
    attended.set(row.eventId, row.attended);
  }

  const own = await registrations().find({
    where: { user: { id: userId }, event: { id: In(eventIds) } },
    relations: { event: true },
    select: { id: true, status: true, event: { id: true } },
  });
  for (const r of own) mine.set(r.event.id, r.status);

  return { counts, attended, mine };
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
    kind: event.kind,
    format: event.format,
    onlineUrl: event.onlineUrl,
    coverUrl: event.coverUrl,
    startsAt: event.startsAt,
    endsAt: event.endsAt,
    points: event.points,
    capacity: event.capacity,
    registrationDeadline: event.registrationDeadline,
    price: event.price,
    status: event.status,
    updatedAt: event.updatedAt,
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

  // Join-ы только «многие к одному» (строка на мероприятие) - хватает limit, без подзапроса take()
  const direction = query.sort === "date_desc" ? "DESC" : "ASC";
  const list = await qb.orderBy("e.startsAt", direction).addOrderBy("e.id", "ASC").limit(LIST_LIMIT).getMany();

  const info = await registrationInfo(list.map((e) => e.id), userId);
  return list.map((e) => toEventDto(e, info, false));
}

/**
 * Одно мероприятие со всеми подробностями. Черновик (DRAFT) виден только его организатору -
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
  const dto = toEventDto(event, await registrationInfo([event.id], userId), true);
  if (event.organizer.id !== userId) return dto;
  const canceledCount = await registrations().count({
    where: { event: { id: event.id }, status: RegistrationStatus.CANCELED },
  });
  return { ...dto, pendingChanges: event.pendingChanges, canceledCount };
}

// ---------- Организатор: свои мероприятия ----------

/** Свои мероприятия (все статусы): черновики без даты - первыми, дальше поздние сверху */
export async function listMine(query: MyEventsQuery, userId: string): Promise<EventDto[]> {
  const qb = events()
    .createQueryBuilder("e")
    .innerJoinAndSelect("e.category", "c")
    .innerJoin("e.organizer", "o")
    .addSelect(["o.id", "o.firstName", "o.lastName"])
    .where("o.id = :userId", { userId });
  if (query.status) qb.andWhere("e.status = :status", { status: query.status });

  const list = await qb
    .orderBy("e.startsAt", "DESC", "NULLS FIRST")
    .addOrderBy("e.updatedAt", "DESC")
    .limit(LIST_LIMIT)
    .getMany();
  const info = await registrationInfo(list.map((e) => e.id), userId);
  return list.map((e) => ({ ...toEventDto(e, info, false), attendedCount: info.attended.get(e.id) ?? 0 }));
}

/** Своё мероприятие; чужое - «не найдено», как и несуществующее */
async function findOwn(id: string, userId: string): Promise<Event> {
  const event = await events().findOne({ where: { id }, relations: { organizer: true, category: true } });
  if (!event || event.organizer.id !== userId) throw new HttpError(404, "Мероприятие не найдено");
  return event;
}

async function findCategory(id: string): Promise<Category> {
  const category = await AppDataSource.getRepository(Category).findOneBy({ id });
  if (!category) throw new HttpError(400, "Проверьте данные формы", { categoryId: "Выберите категорию из списка" });
  return category;
}

/** Поля из запроса → поля модели (categoryId - отдельно, через findCategory) */
function assignFields(event: Event, { categoryId: _categoryId, ...fields }: UpdateEventInput) {
  Object.assign(event, Object.fromEntries(Object.entries(fields).filter(([, v]) => v !== undefined)));
}

function checkDates(event: Event) {
  if (event.startsAt && event.endsAt && event.endsAt <= event.startsAt) {
    throw new HttpError(400, "Проверьте данные формы", { endsAt: "Окончание должно быть позже начала" });
  }
  if (event.registrationDeadline && event.startsAt && event.registrationDeadline > event.startsAt) {
    throw new HttpError(400, "Проверьте данные формы", { registrationDeadline: "Запись должна закончиться до начала" });
  }
}

/**
 * Чего не хватает для публикации: { поле: что сделать }. Ключи - поля API, по ним фронт открывает нужный шаг.
 * requireFuture - начало в будущем: при публикации да, при правке уже идущего мероприятия - нет.
 */
export function publishProblems(event: Event, requireFuture: boolean): Record<string, string> {
  const problems: Record<string, string> = {};
  if (event.description.trim().length < 20) problems.description = "Добавьте описание - хотя бы пару предложений";
  if (!event.startsAt) problems.startsAt = "Укажите дату и время начала";
  else if (requireFuture && event.startsAt <= new Date()) problems.startsAt = "Начало должно быть в будущем";
  if (!event.endsAt) problems.endsAt = "Укажите время окончания";
  if (event.format !== EventFormat.ONLINE && !event.location) problems.location = "Укажите место проведения";
  if (event.format !== EventFormat.OFFLINE && !event.onlineUrl) problems.onlineUrl = "Добавьте ссылку для подключения";
  if (event.capacity === null) problems.capacity = "Укажите вместимость";
  if (!event.requirements) problems.requirements = "Опишите условия участия";
  if (requireFuture && event.registrationDeadline && event.registrationDeadline <= new Date()) {
    problems.registrationDeadline = "Срок записи уже прошёл";
  }
  return problems;
}

/** Новый черновик: виден только организатору, пока его не опубликуют */
export async function createEvent(input: CreateEventInput, userId: string): Promise<EventDto> {
  const event = events().create({
    description: "",
    program: [],
    status: EventStatus.DRAFT,
    organizer: { id: userId },
    category: await findCategory(input.categoryId),
  });
  assignFields(event, input);
  checkDates(event);
  const saved = await events().save(event);
  return getEvent(saved.id, userId);
}

/** Что из изменённого важно записавшимся - для текста уведомления (вместимость, срок записи, обложка - нет) */
const NOTIFY_FIELDS: { label: string; fields: (keyof Event)[] }[] = [
  { label: "название", fields: ["title"] },
  { label: "дату и время", fields: ["startsAt", "endsAt"] },
  { label: "место", fields: ["location", "locationDetails"] },
  { label: "формат и ссылку для подключения", fields: ["format", "onlineUrl"] },
  { label: "программу", fields: ["program"] },
  { label: "описание", fields: ["description", "tagline"] },
  { label: "условия участия", fields: ["requirements"] },
  { label: "стоимость", fields: ["price"] },
  { label: "баллы за участие", fields: ["points"] },
];

/** Значение для сравнения «до/после»; даты - с точностью до минуты (форма редактора секунд не хранит) */
const comparable = (value: unknown) =>
  JSON.stringify(value instanceof Date ? Math.floor(value.getTime() / 60_000) : (value ?? null));

/** Что поменялось для студентов: «дату и время», «место» - по снимку полей до правки */
function changedForStudents(before: Record<string, string>, event: Event): string[] {
  return NOTIFY_FIELDS.filter((g) => g.fields.some((f) => before[f] !== comparable(event[f]))).map((g) => g.label);
}

/** Уведомление записавшимся (кроме отменивших) об изменениях, кроме отключивших; возвращает, скольким отправлено */
async function notifyAboutChanges(event: Event, changes: string[]): Promise<number> {
  if (changes.length === 0) return 0;
  const participants = await registrations().find({
    where: { event: { id: event.id }, status: In(OCCUPYING) },
    relations: { user: true },
    select: { id: true, user: { id: true } },
  });
  const recipients = await allowedRecipients(
    participants.map((r) => r.user.id),
    NotificationType.EVENT_UPDATED,
  );
  if (recipients.length === 0) return 0;
  const list = changes.length > 1 ? `${changes.slice(0, -1).join(", ")} и ${changes.at(-1)}` : changes[0];
  await AppDataSource.getRepository(Notification).insert(
    recipients.map((id) => ({
      type: NotificationType.EVENT_UPDATED,
      title: `Изменения в мероприятии · ${event.title}`.slice(0, 255),
      body: `Организатор обновил ${list}. Проверьте детали на странице мероприятия.`,
      eventId: event.id,
      user: { id },
    })),
  );
  return recipients.length;
}

/**
 * Правка своего мероприятия. Черновик - любые поля по частям. Опубликованное должно остаться полным
 * (те же проверки, что при публикации) и вмещать уже записавшихся; после сохранения черновик правок
 * (pendingChanges) очищается, а записавшиеся получают уведомление о важных изменениях. Завершённое не меняется.
 */
export async function updateEvent(id: string, input: UpdateEventInput, userId: string): Promise<EventDto> {
  const event = await findOwn(id, userId);
  if (event.status === EventStatus.COMPLETED) throw new HttpError(409, "Завершённое мероприятие изменить нельзя");

  const startsBefore = event.startsAt?.getTime();
  const before = Object.fromEntries(
    NOTIFY_FIELDS.flatMap((g) => g.fields).map((f) => [f, comparable(event[f])]),
  );
  if (input.categoryId) event.category = await findCategory(input.categoryId);
  assignFields(event, input);
  checkDates(event);

  const published = event.status === EventStatus.ACTIVE;
  if (published) {
    // Перенести начало можно только в будущее; не трогали дату - уже начавшееся править можно
    const problems = publishProblems(event, event.startsAt?.getTime() !== startsBefore);
    if (Object.keys(problems).length > 0) throw new HttpError(400, "Опубликованное мероприятие должно быть заполнено", problems);
    const { counts } = await registrationInfo([event.id], userId);
    const taken = counts.get(event.id) ?? 0;
    if (event.capacity !== null && event.capacity < taken) {
      throw new HttpError(400, "Проверьте данные формы", { capacity: `Уже записались ${taken} - мест не может быть меньше` });
    }
    event.pendingChanges = null;
  }

  await events().save(event);
  const notifiedCount = published ? await notifyAboutChanges(event, changedForStudents(before, event)) : 0;
  return { ...(await getEvent(event.id, userId)), notifiedCount };
}

/**
 * Черновик правок опубликованного мероприятия: редактор сохраняет сюда по шагам, студенты видят прежнюю версию.
 * Проверяется только формат полей (как в PATCH); полноту проверит «Сохранить изменения» (PATCH).
 */
export async function savePendingChanges(id: string, input: UpdateEventInput, userId: string): Promise<EventDto> {
  const event = await findOwn(id, userId);
  if (event.status !== EventStatus.ACTIVE) throw new HttpError(409, "Черновик правок - только у опубликованного мероприятия");
  if (input.categoryId) await findCategory(input.categoryId);
  // Даты - строками ISO, как придут обратно в редактор
  event.pendingChanges = JSON.parse(JSON.stringify(input)) as Record<string, unknown>;
  await events().save(event);
  return getEvent(event.id, userId);
}

/** Отменить неопубликованные правки - остаётся опубликованная версия */
export async function discardPendingChanges(id: string, userId: string): Promise<EventDto> {
  const event = await findOwn(id, userId);
  event.pendingChanges = null;
  await events().save(event);
  return getEvent(event.id, userId);
}

/** Черновик → на доску (ACTIVE); не хватает данных - 400 с ошибками по полям */
export async function publishEvent(id: string, userId: string): Promise<EventDto> {
  const event = await findOwn(id, userId);
  if (event.status !== EventStatus.DRAFT) throw new HttpError(409, "Мероприятие уже опубликовано");
  const problems = publishProblems(event, true);
  if (Object.keys(problems).length > 0) throw new HttpError(400, "Чтобы опубликовать, заполните все шаги", problems);
  event.status = EventStatus.ACTIVE;
  await events().save(event);
  return getEvent(event.id, userId);
}

/** Удалить можно только черновик: на опубликованное могли записаться */
export async function deleteEvent(id: string, userId: string): Promise<void> {
  const event = await findOwn(id, userId);
  if (event.status !== EventStatus.DRAFT) throw new HttpError(409, "Удалить можно только черновик");
  await events().remove(event);
}

/** Закрыть регистрацию досрочно: срок записи - сейчас. Уже записавшиеся остаются */
export async function closeRegistration(id: string, userId: string): Promise<EventDto> {
  const event = await findOwn(id, userId);
  if (event.status !== EventStatus.ACTIVE || !event.startsAt) throw new HttpError(409, "Мероприятие не опубликовано");
  const now = new Date();
  if (event.startsAt <= now) throw new HttpError(409, "Мероприятие уже началось - запись и так закрыта");
  if (event.registrationDeadline && event.registrationDeadline <= now) throw new HttpError(409, "Регистрация уже закрыта");
  event.registrationDeadline = now;
  await events().save(event);
  return getEvent(event.id, userId);
}

/** Снова открыть регистрацию - до начала мероприятия */
export async function reopenRegistration(id: string, userId: string): Promise<EventDto> {
  const event = await findOwn(id, userId);
  if (event.status !== EventStatus.ACTIVE || !event.startsAt) throw new HttpError(409, "Мероприятие не опубликовано");
  if (event.startsAt <= new Date()) throw new HttpError(409, "Мероприятие уже началось - открыть запись нельзя");
  event.registrationDeadline = null;
  await events().save(event);
  return getEvent(event.id, userId);
}
