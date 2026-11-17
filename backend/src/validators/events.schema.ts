import { z } from "zod";
import { HttpError } from "../middleware/error";
import { EventFormat, EventKind, EventStatus, EventType } from "../models/Event";

/** GET /events - фильтры доски; всё необязательно, пустые строки считаются отсутствием фильтра */
export const eventsQuerySchema = z.object({
  q: z.string().trim().max(200).optional().transform((v) => v || undefined),
  categoryId: z.uuid("Неизвестная категория").optional(),
  format: z.enum(EventFormat).optional(),
  dateFrom: z.coerce.date({ error: "Некорректная дата" }).optional(),
  dateTo: z.coerce.date({ error: "Некорректная дата" }).optional(),
  sort: z.enum(["date_asc", "date_desc"]).default("date_asc"),
});

/** :id мероприятия; не UUID - сразу «не найдено», без запроса в БД */
export const eventIdSchema = z.uuid();

export function parseEventId(value: unknown): string {
  const id = eventIdSchema.safeParse(value);
  if (!id.success) throw new HttpError(404, "Мероприятие не найдено");
  return id.data;
}

/** PATCH /events/:id/registrations/:userId - отметка посещения */
const attendanceStatus = z.enum(["ATTENDED", "MISSED", "REGISTERED"], { error: "Статус - ATTENDED, MISSED или REGISTERED" });

export const attendanceSchema = z.strictObject({ status: attendanceStatus });

/** PATCH /events/:id/registrations - массовая отметка */
export const bulkAttendanceSchema = z.strictObject({
  userIds: z
    .array(z.uuid({ error: "Неверный идентификатор участника" }))
    .min(1, "Выберите участников")
    .max(1000, "Не больше 1000 участников за раз"),
  status: attendanceStatus,
});

/** :userId участника; не UUID - «не записан» */
export function parseUserId(value: unknown): string {
  const id = z.uuid().safeParse(value);
  if (!id.success) throw new HttpError(404, "Студент не записан на это мероприятие");
  return id.data;
}

/** GET /events/mine - без status все свои */
export const myEventsQuerySchema = z.object({
  status: z.enum(EventStatus).optional(),
});

/** Необязательная строка: пустая или из пробелов - null («очистить поле») */
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Не длиннее ${max} символов`)
    .nullish()
    .transform((v) => v || null);

/** Время пункта программы: «09:30» */
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Время в формате ЧЧ:ММ");

const programItem = z
  .strictObject({
    start: time,
    end: time,
    title: z.string().trim().min(1, "Назовите пункт программы").max(200),
    description: optionalText(500),
    // Ведущий: «Елена Волкова», «Команда студсовета»
    host: optionalText(100),
  })
  .refine((item) => item.end > item.start, { message: "Конец позже начала", path: ["end"] });

export const POLL_OPTIONS_MAX = 10;
export const PRIZE_MAX = 200;

/**
 * Голосование. Черновик сохраняется по шагам: вопрос и варианты могут быть пустыми, полноту проверяет публикация.
 * id варианта - тот, что выдал сервер; у нового нет (или неизвестный) - сервер выдаст.
 */
const pollSettings = z.strictObject({
  question: z.string().trim().max(300, "Вопрос - до 300 символов"),
  options: z
    .array(
      z.strictObject({
        id: z.string().max(64).optional(),
        text: z.string().trim().max(200, "Вариант - до 200 символов"),
      }),
    )
    .max(POLL_OPTIONS_MAX, `Не больше ${POLL_OPTIONS_MAX} вариантов`),
  multiple: z.boolean(),
  anonymous: z.boolean(),
  resultsHidden: z.boolean(),
});

/**
 * Поля мероприятия. Черновик сохраняется по шагам, поэтому кроме названия и категории всё необязательно;
 * полноту для публикации проверяет сервис (publishProblems). null - очистить поле.
 */
const eventFields = {
  title: z.string().trim().min(3, "Название - от 3 символов").max(80, "Название - до 80 символов"),
  categoryId: z.uuid("Выберите категорию"),
  description: z.string().trim().max(5000, "Описание - до 5000 символов"),
  kind: z.enum(EventKind).nullable(),
  format: z.enum(EventFormat),
  startsAt: z.coerce.date({ error: "Некорректная дата" }).nullable(),
  endsAt: z.coerce.date({ error: "Некорректная дата" }).nullable(),
  location: optionalText(255),
  locationDetails: optionalText(255),
  onlineUrl: z.url({ error: "Ссылка вида https://…" }).max(500).nullish().or(z.literal("").transform(() => null)),
  // Только загруженная через POST /uploads/cover
  coverUrl: optionalText(500).refine((v) => v === null || /^\/uploads\/covers\/[\w.-]+$/.test(v), "Загрузите обложку заново"),
  tagline: optionalText(200),
  requirements: optionalText(3000),
  program: z.array(programItem).max(30, "Не больше 30 пунктов"),
  points: z.number().int("Целое число").min(0, "Не меньше 0").max(1000, "Не больше 1000"),
  capacity: z.number().int("Целое число").min(1, "Хотя бы одно место").max(100000).nullable(),
  registrationDeadline: z.coerce.date({ error: "Некорректная дата" }).nullable(),
  price: z.number().int("Целое число").min(0, "Не меньше 0").max(100000, "Не больше 100 000 ₽"),
  // Только у голосования (у мероприятия - игнорируется)
  poll: pollSettings,
  // Призы за места: [0] - за 1 место, дальше 2 и 3 - по желанию; [] - без призов
  prizes: z
    .array(z.string().trim().min(1, "Опишите приз").max(PRIZE_MAX, `Приз - до ${PRIZE_MAX} символов`))
    .max(3, "Призовых мест - не больше трёх"),
};

/** POST /events - новый черновик: нужны только название и категория; type - только при создании */
export const createEventSchema = z
  .strictObject({ ...eventFields, type: z.enum(EventType) })
  .partial()
  .required({ title: true, categoryId: true });

/** PATCH /events/:id - любые из полей */
export const updateEventSchema = z.strictObject(eventFields).partial();

/** PUT /events/:id/vote - свой выбор целиком (переголосовать - тот же запрос с новым выбором) */
export const voteSchema = z.strictObject({
  optionIds: z
    .array(z.uuid({ error: "Неизвестный вариант" }))
    .min(1, "Выберите вариант")
    .max(POLL_OPTIONS_MAX),
});

/** PUT /events/:id/prizes - призы отдельно от остальных полей (можно и у завершённого) */
export const prizesSchema = z.strictObject({ prizes: eventFields.prizes });

/** PUT /events/:id/winners - призёры целиком: кто и какое место (на место - один или несколько) */
export const winnersSchema = z.strictObject({
  winners: z
    .array(
      z.strictObject({
        userId: z.uuid({ error: "Неверный идентификатор студента" }),
        place: z.number().int().min(1, "Место - от 1 до 3").max(3, "Место - от 1 до 3"),
      }),
    )
    .max(300, "Слишком много призёров"),
});

/** POST /events/:id/review — решение ответственного за направление. */
export const eventReviewDecisionSchema = z
  .strictObject({
    decision: z.enum(["APPROVE", "REJECT"]),
    comment: z.string().trim().max(2000, "Комментарий — до 2000 символов").optional(),
  })
  .superRefine((value, ctx) => {
    if (value.decision === "REJECT" && !value.comment) {
      ctx.addIssue({ code: "custom", path: ["comment"], message: "Укажите причину отклонения" });
    }
  });

export const EVENT_REPORT_FIELDS = [
  "title",
  "category",
  "dates",
  "format",
  "location",
  "organizer",
  "responsible",
  "points",
  "price",
  "attendeeCount",
  "participants",
  "studentOrganizers",
  "achievements",
  "question",
  "voterCount",
  "results",
  "votes",
] as const;

/** POST /events/:id/report — выбранные организатором или администратором колонки XLSX. */
export const eventReportSchema = z.strictObject({
  fields: z
    .array(z.enum(EVENT_REPORT_FIELDS))
    .min(1, "Выберите хотя бы одно поле")
    .max(EVENT_REPORT_FIELDS.length)
    .refine((fields) => new Set(fields).size === fields.length, "Поля отчёта не должны повторяться"),
});

export type EventsQuery = z.infer<typeof eventsQuerySchema>;
export type MyEventsQuery = z.infer<typeof myEventsQuerySchema>;
export type EventReviewDecisionInput = z.infer<typeof eventReviewDecisionSchema>;
export type EventReportInput = z.infer<typeof eventReportSchema>;
export type EventReportField = EventReportInput["fields"][number];
export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
export type PollSettingsInput = z.infer<typeof pollSettings>;
export type VoteInput = z.infer<typeof voteSchema>;
export type WinnersInput = z.infer<typeof winnersSchema>;
export type PrizesInput = z.infer<typeof prizesSchema>;
