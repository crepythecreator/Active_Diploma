import { randomUUID } from "node:crypto";
import { In } from "typeorm";
import { AppDataSource } from "../config/data-source";
import { likePattern } from "../utils/search";
import { HttpError } from "../middleware/error";
import { Category } from "../models/Category";
import { Event, EventFormat, EventStatus, EventType, type EventKind, type EventProgramItem, type PollSettings } from "../models/Event";
import { EventRegistration, OCCUPYING_STATUSES, RegistrationStatus } from "../models/EventRegistration";
import { Notification, NotificationType } from "../models/Notification";
import { PollVote } from "../models/PollVote";
import type {
  CreateEventInput,
  EventsQuery,
  MyEventsQuery,
  PollSettingsInput,
  UpdateEventInput,
} from "../validators/events.schema";
import { allowedRecipients } from "./notifications.service";
import { maxWinnerPlace, placesOf, type PlaceDto } from "./winners.service";
import { assertCanManageEvent, canManageEvent, manageableEventIds } from "./eventAccess.service";

/**
 * Голосование в ответах API. votes - null, пока результаты этому пользователю не видны:
 * видны организатору, всем после завершения и проголосовавшим, если результаты не скрыты до итогов.
 */
export interface PollDto {
  question: string;
  options: { id: string; text: string; votes: number | null }[];
  multiple: boolean;
  anonymous: boolean;
  resultsHidden: boolean;
  /** Сколько студентов проголосовало (видно всем) */
  votersCount: number;
  /** Варианты, за которые голосовал текущий пользователь; [] - не голосовал */
  myOptionIds: string[];
  resultsVisible: boolean;
}

/** Мероприятие в ответах API (EventDto на фронте) */
export interface EventDto {
  id: string;
  type: EventType;
  /** Только у голосования */
  poll?: PollDto;
  /** Призы за места: [0] - за 1 место; [] - без призов */
  prizes: string[];
  /** Места с призами и призёрами - в GET /events/:id, если призы есть */
  places?: PlaceDto[];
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
  /** Текущий пользователь — владелец мероприятия. */
  isOwner: boolean;
  /** Текущий пользователь — владелец или добавленный редактор. */
  canEdit: boolean;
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

/** Голоса по спискам голосований: проголосовавшие, голоса по вариантам и свой выбор - двумя запросами */
async function pollInfo(list: Event[], userId: string) {
  const voters = new Map<string, number>();
  const votes = new Map<string, number>(); // ключ - id варианта (уникален между голосованиями)
  const mine = new Map<string, string[]>();
  const ids = list.filter((e) => e.type === EventType.POLL).map((e) => e.id);
  if (ids.length === 0) return { voters, votes, mine };

  const [counts, own] = await Promise.all([
    AppDataSource.query(
      `SELECT "eventId", "optionId", count(*)::int AS votes,
              (SELECT count(DISTINCT "userId") FROM poll_votes p WHERE p."eventId" = v."eventId")::int AS voters
       FROM poll_votes v WHERE "eventId" = ANY($1) GROUP BY "eventId", "optionId"`,
      [ids],
    ) as Promise<{ eventId: string; optionId: string; votes: number; voters: number }[]>,
    AppDataSource.query(`SELECT "eventId", "optionId" FROM poll_votes WHERE "eventId" = ANY($1) AND "userId" = $2`, [
      ids,
      userId,
    ]) as Promise<{ eventId: string; optionId: string }[]>,
  ]);
  for (const row of counts) {
    voters.set(row.eventId, row.voters);
    votes.set(row.optionId, row.votes);
  }
  for (const row of own) (mine.get(row.eventId) ?? mine.set(row.eventId, []).get(row.eventId)!).push(row.optionId);
  return { voters, votes, mine };
}

type PollInfo = Awaited<ReturnType<typeof pollInfo>>;

function toPollDto(event: Event, info: PollInfo, userId: string, canEdit: boolean): PollDto {
  const poll = event.poll ?? emptyPoll();
  const myOptionIds = info.mine.get(event.id) ?? [];
  const resultsVisible =
    canEdit ||
    event.status === EventStatus.COMPLETED ||
    (!poll.resultsHidden && myOptionIds.length > 0);
  return {
    question: poll.question,
    options: poll.options.map((o) => ({ id: o.id, text: o.text, votes: resultsVisible ? (info.votes.get(o.id) ?? 0) : null })),
    multiple: poll.multiple,
    anonymous: poll.anonymous,
    resultsHidden: poll.resultsHidden,
    votersCount: info.voters.get(event.id) ?? 0,
    myOptionIds,
    resultsVisible,
  };
}

const emptyPoll = (): PollSettings => ({ question: "", options: [], multiple: false, anonymous: true, resultsHidden: false });

function toEventDto(
  event: Event,
  info: { counts: Map<string, number>; mine: Map<string, RegistrationStatus> },
  withDetails: boolean,
  poll: { info: PollInfo; userId: string },
  access: { canEdit: boolean },
): EventDto {
  const dto: EventDto = {
    id: event.id,
    type: event.type,
    prizes: event.prizes ?? [],
    ...(event.type === EventType.POLL && { poll: toPollDto(event, poll.info, poll.userId, access.canEdit) }),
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
    isOwner: event.organizer.id === poll.userId,
    canEdit: access.canEdit,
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

  // Голосование видно во всех месяцах, когда оно идёт: началось раньше - но ещё не закончилось
  if (query.dateFrom) {
    qb.andWhere(`(e."startsAt" >= :dateFrom OR (e.type = :poll AND e."endsAt" > :dateFrom))`, {
      dateFrom: query.dateFrom,
      poll: EventType.POLL,
    });
  }
  if (query.dateTo) qb.andWhere('e."startsAt" < :dateTo', { dateTo: query.dateTo });
  if (query.categoryId) qb.andWhere("c.id = :categoryId", { categoryId: query.categoryId });
  if (query.format) qb.andWhere("e.format = :format", { format: query.format });
  if (query.q) {
    qb.andWhere("(e.title ILIKE :q OR e.description ILIKE :q OR e.location ILIKE :q)", { q: likePattern(query.q) });
  }

  // Join-ы только «многие к одному» (строка на мероприятие) - хватает limit, без подзапроса take()
  const direction = query.sort === "date_desc" ? "DESC" : "ASC";
  const list = await qb.orderBy("e.startsAt", direction).addOrderBy("e.id", "ASC").limit(LIST_LIMIT).getMany();

  const [info, polls, manageable] = await Promise.all([
    registrationInfo(list.map((e) => e.id), userId),
    pollInfo(list, userId),
    manageableEventIds(list, userId),
  ]);
  return list.map((e) => toEventDto(e, info, false, { info: polls, userId }, { canEdit: manageable.has(e.id) }));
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

  if (!event) {
    throw new HttpError(404, "Мероприятие не найдено");
  }
  const editable = await canManageEvent(event, userId);
  if (event.status === EventStatus.DRAFT && !editable) throw new HttpError(404, "Мероприятие не найдено");
  const [info, polls] = await Promise.all([registrationInfo([event.id], userId), pollInfo([event], userId)]);
  const base = toEventDto(event, info, true, { info: polls, userId }, { canEdit: editable });
  const dto = base.prizes.length > 0 ? { ...base, places: await placesOf(event) } : base;
  if (!editable) return dto;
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
    .leftJoin("e.editors", "editor")
    .leftJoin("editor.user", "editorUser")
    .where("o.id = :userId OR editorUser.id = :userId", { userId })
    .distinct(true);
  if (query.status) qb.andWhere("e.status = :status", { status: query.status });

  const list = await qb
    .orderBy("e.startsAt", "DESC", "NULLS FIRST")
    .addOrderBy("e.updatedAt", "DESC")
    .limit(LIST_LIMIT)
    .getMany();
  const [info, polls] = await Promise.all([registrationInfo(list.map((e) => e.id), userId), pollInfo(list, userId)]);
  return list.map((e) => ({
    ...toEventDto(e, info, false, { info: polls, userId }, { canEdit: true }),
    attendedCount: info.attended.get(e.id) ?? 0,
  }));
}

/** Мероприятие, которым пользователь может управлять; чужое скрывается как несуществующее. */
async function findEditable(id: string, userId: string): Promise<Event> {
  const event = await events().findOne({ where: { id }, relations: { organizer: true, category: true } });
  await assertCanManageEvent(event, userId);
  if (!event) throw new HttpError(404, "Мероприятие не найдено");
  return event;
}

async function findCategory(id: string): Promise<Category> {
  const category = await AppDataSource.getRepository(Category).findOneBy({ id });
  if (!category) throw new HttpError(400, "Проверьте данные формы", { categoryId: "Выберите категорию из списка" });
  return category;
}

/**
 * Варианты голосования: известные id сохраняются, новым (и повторам) сервер выдаёт свои -
 * голоса ссылаются на id, поэтому клиент их не придумывает.
 */
function normalizePoll(input: PollSettingsInput, current: PollSettings | null): PollSettings {
  const known = new Set(current?.options.map((o) => o.id));
  const used = new Set<string>();
  const options = input.options.map(({ id, text }) => {
    const keep = id && known.has(id) && !used.has(id);
    const optionId = keep ? id : randomUUID();
    used.add(optionId);
    return { id: optionId, text };
  });
  return { ...input, options };
}

/** Поля из запроса → поля модели (categoryId - отдельно, через findCategory; poll - только у голосования) */
function assignFields(event: Event, { categoryId: _categoryId, poll, ...fields }: UpdateEventInput) {
  Object.assign(event, Object.fromEntries(Object.entries(fields).filter(([, v]) => v !== undefined)));
  if (poll && event.type === EventType.POLL) event.poll = normalizePoll(poll, event.poll);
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
  if (event.type === EventType.POLL) return pollPublishProblems(event, requireFuture);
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

/**
 * Голосование: вопрос, от двух разных вариантов, начало и окончание (окончание - в будущем).
 * Начало может быть и в прошлом - тогда голосование открывается сразу после публикации.
 */
function pollPublishProblems(event: Event, requireFuture: boolean): Record<string, string> {
  const problems: Record<string, string> = {};
  const poll = event.poll ?? emptyPoll();
  if (!poll.question.trim()) problems["poll.question"] = "Сформулируйте вопрос";
  const texts = poll.options.map((o) => o.text.trim().toLowerCase());
  if (texts.some((t) => !t)) problems["poll.options"] = "Заполните или удалите пустые варианты";
  else if (texts.length < 2) problems["poll.options"] = "Добавьте хотя бы два варианта";
  else if (new Set(texts).size !== texts.length) problems["poll.options"] = "Варианты повторяются";
  if (!event.startsAt) problems.startsAt = "Укажите, когда начинается голосование";
  if (!event.endsAt) problems.endsAt = "Укажите, когда голосование заканчивается";
  else if (requireFuture && event.endsAt <= new Date()) problems.endsAt = "Окончание должно быть в будущем";
  return problems;
}

/** Новый черновик: виден только организатору, пока его не опубликуют */
export async function createEvent(input: CreateEventInput, userId: string): Promise<EventDto> {
  const type = input.type ?? EventType.EVENT;
  const event = events().create({
    type,
    poll: type === EventType.POLL ? emptyPoll() : null,
    description: "",
    program: [],
    status: EventStatus.DRAFT,
    organizer: { id: userId },
    category: await findCategory(input.categoryId),
  });
  const { type: _type, ...fields } = input;
  assignFields(event, fields);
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
  { label: "призы", fields: ["prizes"] },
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
  const event = await findEditable(id, userId);
  if (event.status === EventStatus.COMPLETED) throw new HttpError(409, "Завершённое мероприятие изменить нельзя");

  const startsBefore = event.startsAt?.getTime();
  const before = Object.fromEntries(
    NOTIFY_FIELDS.flatMap((g) => g.fields).map((f) => [f, comparable(event[f])]),
  );
  if (input.categoryId) event.category = await findCategory(input.categoryId);
  const pollBefore = pollKey(event.poll);
  assignFields(event, input);
  checkDates(event);
  // Призов не меньше, чем занятых мест: убрать приз за 3 место, когда призёр за него уже есть, нельзя
  if (input.prizes) {
    const taken = await maxWinnerPlace(event.id);
    if (event.prizes.length < taken) {
      throw new HttpError(400, "Проверьте данные формы", { prizes: `Уже есть призёры за ${taken} место - сначала уберите их в итогах` });
    }
  }
  if (pollKey(event.poll) !== pollBefore && (await hasVotes(event.id))) {
    throw new HttpError(400, "Проверьте данные формы", { poll: "Уже есть голоса - вопрос, варианты и режимы не меняются" });
  }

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

/** Настройки голосования для сравнения «до/после»: jsonb не хранит порядок ключей, поэтому - по значениям */
const pollKey = (poll: PollSettings | null) =>
  poll && JSON.stringify([poll.question, poll.options.map((o) => [o.id, o.text]), poll.multiple, poll.anonymous, poll.resultsHidden]);

const hasVotes = (eventId: string) => AppDataSource.getRepository(PollVote).exists({ where: { event: { id: eventId } } });

/**
 * Черновик правок опубликованного мероприятия: редактор сохраняет сюда по шагам, студенты видят прежнюю версию.
 * Проверяется только формат полей (как в PATCH); полноту проверит «Сохранить изменения» (PATCH).
 */
export async function savePendingChanges(id: string, input: UpdateEventInput, userId: string): Promise<EventDto> {
  const event = await findEditable(id, userId);
  if (event.status !== EventStatus.ACTIVE) throw new HttpError(409, "Черновик правок - только у опубликованного мероприятия");
  if (input.categoryId) await findCategory(input.categoryId);
  // Даты - строками ISO, как придут обратно в редактор
  event.pendingChanges = JSON.parse(JSON.stringify(input)) as Record<string, unknown>;
  await events().save(event);
  return getEvent(event.id, userId);
}

/** Отменить неопубликованные правки - остаётся опубликованная версия */
export async function discardPendingChanges(id: string, userId: string): Promise<EventDto> {
  const event = await findEditable(id, userId);
  event.pendingChanges = null;
  await events().save(event);
  return getEvent(event.id, userId);
}

/** Черновик → на доску (ACTIVE); не хватает данных - 400 с ошибками по полям */
export async function publishEvent(id: string, userId: string): Promise<EventDto> {
  const event = await findEditable(id, userId);
  if (event.status !== EventStatus.DRAFT) throw new HttpError(409, "Мероприятие уже опубликовано");
  const problems = publishProblems(event, true);
  if (Object.keys(problems).length > 0) throw new HttpError(400, "Чтобы опубликовать, заполните все шаги", problems);
  event.status = EventStatus.ACTIVE;
  await events().save(event);
  return getEvent(event.id, userId);
}

/** Удалить можно только черновик: на опубликованное могли записаться */
export async function deleteEvent(id: string, userId: string): Promise<void> {
  const event = await findEditable(id, userId);
  if (event.organizer.id !== userId) throw new HttpError(404, "Мероприятие не найдено");
  if (event.status !== EventStatus.DRAFT) throw new HttpError(409, "Удалить можно только черновик");
  await events().remove(event);
}

/** Закрыть регистрацию досрочно: срок записи - сейчас. Уже записавшиеся остаются */
export async function closeRegistration(id: string, userId: string): Promise<EventDto> {
  const event = await findEditable(id, userId);
  if (event.type === EventType.POLL) throw new HttpError(409, "У голосования нет записи");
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
  const event = await findEditable(id, userId);
  if (event.type === EventType.POLL) throw new HttpError(409, "У голосования нет записи");
  if (event.status !== EventStatus.ACTIVE || !event.startsAt) throw new HttpError(409, "Мероприятие не опубликовано");
  if (event.startsAt <= new Date()) throw new HttpError(409, "Мероприятие уже началось - открыть запись нельзя");
  event.registrationDeadline = null;
  await events().save(event);
  return getEvent(event.id, userId);
}
