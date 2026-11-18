import ExcelJS from "exceljs";
import { AppDataSource } from "../config/data-source";
import { env } from "../config/env";
import { HttpError } from "../middleware/error";
import { Event, EventFormat, EventStatus, EventType } from "../models/Event";
import { EventRegistration, RegistrationStatus } from "../models/EventRegistration";
import { Role } from "../models/User";
import type { StatsPeriod } from "../validators/admin.schema";
import type { EventReportField } from "../validators/events.schema";
import { pollResults } from "./polls.service";
import { placesOf } from "./winners.service";
import { listForEvent, type StudentBriefDto } from "./studentOrganizers.service";
import { assertCanManageEvent } from "./eventAccess.service";
import { groups as statsGroups, overview } from "./stats.service";

interface ReportColumn {
  header: string;
  width: number;
}

const EVENT_COLUMNS: Partial<Record<EventReportField, ReportColumn>> = {
  title: { header: "Мероприятие", width: 36 },
  category: { header: "Категория", width: 24 },
  dates: { header: "Дата", width: 20 },
  format: { header: "Формат", width: 16 },
  location: { header: "Место проведения", width: 34 },
  organizer: { header: "Организатор", width: 28 },
  responsible: { header: "Ответственный", width: 26 },
  points: { header: "Баллы", width: 12 },
  price: { header: "Стоимость участия", width: 18 },
  attendeeCount: { header: "Количество участников", width: 22 },
  participants: { header: "Участники-студенты", width: 44 },
  studentOrganizers: { header: "Организаторы-студенты", width: 44 },
  achievements: { header: "Достижения", width: 36 },
};

const POLL_COLUMNS: Partial<Record<EventReportField, ReportColumn>> = {
  title: { header: "Голосование", width: 36 },
  category: { header: "Категория", width: 24 },
  dates: { header: "Даты", width: 26 },
  organizer: { header: "Организатор", width: 28 },
  responsible: { header: "Ответственный", width: 26 },
  question: { header: "Вопрос", width: 36 },
  voterCount: { header: "Проголосовали", width: 16 },
  results: { header: "Результаты", width: 44 },
  votes: { header: "Голоса", width: 60 },
};

const DEFAULT_EVENT_FIELDS: EventReportField[] = [
  "title", "dates", "organizer", "responsible", "participants", "studentOrganizers", "achievements",
];
const DEFAULT_POLL_FIELDS: EventReportField[] = [
  "title", "dates", "organizer", "responsible", "question", "voterCount", "results", "votes",
];

const FORMAT_LABEL: Record<EventFormat, string> = {
  OFFLINE: "Очно",
  ONLINE: "Онлайн",
  HYBRID: "Гибридный",
};

export interface EventReport {
  fileName: string;
  buffer: Buffer;
}

type ReportValue = string | number;

interface EventReportData {
  fileName: string;
  selected: EventReportField[];
  columns: Partial<Record<EventReportField, ReportColumn>>;
  values: Partial<Record<EventReportField, ReportValue>>;
}

export interface EventReportPreview {
  columns: { field: EventReportField; header: string; value: ReportValue }[];
}

/** «07.11.2026», многодневное - «07.11.2026 - 08.11.2026» (по часовому поясу вуза) */
function formatDates(startsAt: Date, endsAt: Date): string {
  const format = new Intl.DateTimeFormat("ru-RU", { timeZone: env.APP_TIMEZONE, day: "2-digit", month: "2-digit", year: "numeric" });
  const start = format.format(startsAt);
  const end = format.format(endsAt);
  return start === end ? start : `${start} - ${end}`;
}

/**
 * «Достижения»: по месту на строку - «1 место (приз: Сертификат на 5000 ₽): Иванов Иван, ИВТ-21; Петров Пётр, ИВТ-22».
 * Место без призёров - «не присуждено»; без призов - пусто (организатор допишет вручную).
 */
const achievementLines = (places: Awaited<ReturnType<typeof placesOf>>) =>
  places
    .map((p) => {
      const winners = p.winners.map((w) => `${w.lastName} ${w.firstName}${w.groupName ? `, ${w.groupName}` : ""}`).join("; ");
      return `${p.place} место (приз: ${p.prize}): ${winners || "не присуждено"}`;
    })
    .join("\n");

/** Нумерованный список в ячейке: «1. Иванов Иван, ИВТ-21» */
const studentLines = (students: StudentBriefDto[]) =>
  students.map((s, i) => `${i + 1}. ${s.lastName} ${s.firstName}${s.groupName ? `, ${s.groupName}` : ""}`).join("\n");

function selectFields(
  requested: EventReportField[] | undefined,
  columns: Partial<Record<EventReportField, ReportColumn>>,
  defaults: EventReportField[],
): EventReportField[] {
  const selected = requested ?? defaults;
  const unsupported = selected.filter((field) => !columns[field]);
  if (unsupported.length > 0) {
    throw new HttpError(400, "Выбранные поля не подходят для этого типа отчёта", {
      fields: `Недоступные поля: ${unsupported.join(", ")}`,
    });
  }
  return selected;
}

function setColumns(sheet: ExcelJS.Worksheet, selected: EventReportField[], columns: Partial<Record<EventReportField, ReportColumn>>) {
  sheet.columns = selected.map((field) => columns[field]!);
}

/** Данные отчёта и предпросмотра: одна и та же выборка гарантирует совпадение с XLSX. */
async function buildEventReportData(
  eventId: string,
  actorId: string,
  roles: Role[],
  requestedFields?: EventReportField[],
): Promise<EventReportData> {
  const event = await AppDataSource.getRepository(Event).findOne({
    where: { id: eventId },
    relations: { organizer: { organizerProfile: true }, category: true },
  });
  if (!roles.includes(Role.ADMIN)) await assertCanManageEvent(event, actorId);
  if (!event) throw new HttpError(404, "Мероприятие не найдено");
  if (event.status !== EventStatus.COMPLETED) throw new HttpError(409, "Отчёт доступен после завершения мероприятия");
  if (event.type === EventType.POLL) return pollReportData(event, requestedFields);

  const selected = selectFields(requestedFields, EVENT_COLUMNS, DEFAULT_EVENT_FIELDS);

  const attended = await AppDataSource.getRepository(EventRegistration).find({
    where: { event: { id: eventId }, status: RegistrationStatus.ATTENDED },
    relations: { user: { studentProfile: true } },
    order: { user: { lastName: "ASC", firstName: "ASC" } },
  });
  const participants: StudentBriefDto[] = attended.map(({ user }) => ({
    userId: user.id,
    firstName: user.firstName,
    lastName: user.lastName,
    course: user.studentProfile?.course ?? null,
    groupName: user.studentProfile?.groupName ?? null,
  }));
  const team = await listForEvent(eventId);
  const places = await placesOf(event);

  const values: Partial<Record<EventReportField, ReportValue>> = {
    title: event.title,
    category: event.category.name,
    // У завершённого даты есть всегда (CHECK в Event)
    dates: formatDates(event.startsAt!, event.endsAt!),
    format: FORMAT_LABEL[event.format],
    location: [event.location ?? (event.format === EventFormat.ONLINE ? "Онлайн" : ""), event.locationDetails]
      .filter(Boolean)
      .join(" · "),
    organizer: event.organizer.organizerProfile?.department ?? "",
    responsible: `${event.organizer.lastName} ${event.organizer.firstName}`,
    points: event.points,
    price: event.price > 0 ? `${event.price} ₽` : "Бесплатно",
    attendeeCount: participants.length,
    participants: studentLines(participants),
    studentOrganizers: studentLines(team),
    achievements: achievementLines(places),
  };
  return { fileName: `Отчёт - ${event.title}.xlsx`, selected, columns: EVENT_COLUMNS, values };
}

/** Отчёт по завершённому мероприятию: один лист, одна строка; участники - кто пришёл. */
export async function eventReport(
  eventId: string,
  actorId: string,
  roles: Role[],
  requestedFields?: EventReportField[],
): Promise<EventReport> {
  const data = await buildEventReportData(eventId, actorId, roles, requestedFields);
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Отчёт");
  setColumns(sheet, data.selected, data.columns);
  sheet.addRow(data.selected.map((field) => data.values[field] ?? ""));
  return finish(workbook, sheet, data.fileName);
}

export async function eventReportPreview(
  eventId: string,
  actorId: string,
  roles: Role[],
  requestedFields?: EventReportField[],
): Promise<EventReportPreview> {
  const data = await buildEventReportData(eventId, actorId, roles, requestedFields);
  const previewValue = (value: ReportValue): ReportValue =>
    typeof value === "string" && value.length > 600 ? `${value.slice(0, 600).trimEnd()}\n…` : value;
  return {
    columns: data.selected.map((field) => ({
      field,
      header: data.columns[field]!.header,
      value: previewValue(data.values[field] ?? ""),
    })),
  };
}

const percent = (part: number, total: number) => (total > 0 ? Math.round((part / total) * 100) : 0);

/**
 * Отчёт по завершённому голосованию: один лист, одна строка, как у мероприятия. Результаты - нумерованным
 * списком «Вариант - 12 (40%)» (доля - от проголосовавших). У открытого - ещё колонка «Голоса» поимённо.
 */
async function pollReportData(event: Event, requestedFields?: EventReportField[]): Promise<EventReportData> {
  const results = await pollResults(event.id, event.organizer.id, env.APP_TIMEZONE);
  const availableColumns = results.voters ? POLL_COLUMNS : { ...POLL_COLUMNS, votes: undefined };
  const defaults = results.voters ? DEFAULT_POLL_FIELDS : DEFAULT_POLL_FIELDS.filter((field) => field !== "votes");
  const selected = selectFields(requestedFields, availableColumns, defaults);
  const textOf = new Map(results.options.map((o) => [o.id, o.text]));

  const values: Partial<Record<EventReportField, ReportValue>> = {
    title: event.title,
    category: event.category.name,
    dates: formatDates(event.startsAt!, event.endsAt!),
    organizer: event.organizer.organizerProfile?.department ?? "",
    responsible: `${event.organizer.lastName} ${event.organizer.firstName}`,
    question: event.poll?.question ?? "",
    voterCount: results.votersCount,
    results: results.options
      .map((o, i) => `${i + 1}. ${o.text} - ${o.votes} (${percent(o.votes, results.votersCount)}%)`)
      .join("\n"),
    votes: results.voters
      ?.map(
        (v, i) =>
          `${i + 1}. ${v.lastName} ${v.firstName}${v.groupName ? `, ${v.groupName}` : ""} - ` +
          v.optionIds.map((id) => textOf.get(id) ?? "").join("; "),
      )
      .join("\n") ?? "",
  };
  return { fileName: `Итоги голосования - ${event.title}.xlsx`, selected, columns: availableColumns, values };
}

/** Единое оформление листов отчётов: рамки, шапка и закреплённая первая строка. */
function styleSheet(sheet: ExcelJS.Worksheet): void {
  const border = { style: "thin", color: { argb: "FFBFBFBF" } } as const;
  sheet.eachRow((row, index) => {
    row.eachCell({ includeEmpty: true }, (cell) => {
      cell.alignment = { vertical: "top", wrapText: true };
      cell.border = { top: border, left: border, bottom: border, right: border };
      if (index === 1) {
        cell.font = { bold: true };
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFEEEEE9" } };
      }
    });
  });
  sheet.views = [{ state: "frozen", ySplit: 1 }];
}

async function finishWorkbook(workbook: ExcelJS.Workbook, fileName: string): Promise<EventReport> {
  workbook.worksheets.forEach(styleSheet);
  const buffer = Buffer.from(await workbook.xlsx.writeBuffer());
  return { fileName, buffer };
}

/** Оформление одного листа и готовый файл. */
async function finish(workbook: ExcelJS.Workbook, _sheet: ExcelJS.Worksheet, fileName: string): Promise<EventReport> {
  return finishWorkbook(workbook, fileName);
}

const attendanceRate = (attended: number, completedRegistered: number) =>
  completedRegistered > 0 ? `${Math.round((attended / completedRegistered) * 100)}%` : "—";

/** Полный административный отчёт по текущему периоду статистики, каждый срез — на отдельном листе. */
export async function adminStatsReport(period: StatsPeriod): Promise<EventReport> {
  const [data, groupRows] = await Promise.all([overview(period), statsGroups(period)]);
  const workbook = new ExcelJS.Workbook();

  const summary = workbook.addWorksheet("Сводка");
  summary.columns = [{ header: "Показатель", width: 34 }, { header: "Значение", width: 20 }];
  summary.addRows([
    ["Мероприятий", data.totals.events],
    ["Завершено", data.totals.completed],
    ["Активно", data.totals.active],
    ["Записались", data.totals.registered],
    ["Пришли", data.totals.attended],
    ["Не пришли", data.totals.missed],
    ["Отменили запись", data.totals.canceled],
    ["Явка", attendanceRate(data.totals.attended, data.totals.completedRegistered)],
    ["Активных студентов", data.totals.activeStudents],
    ["Всего студентов", data.totals.students],
    ["Начислено баллов", data.totals.pointsAwarded],
  ]);

  const months = workbook.addWorksheet("По месяцам");
  months.columns = [
    { header: "Месяц", width: 16 }, { header: "Мероприятий", width: 16 }, { header: "Записались", width: 16 },
    { header: "Пришли", width: 14 }, { header: "Не пришли", width: 14 }, { header: "Явка", width: 12 },
  ];
  months.addRows(data.byMonth.map((row) => [
    row.month, row.events, row.registered, row.attended, row.missed, attendanceRate(row.attended, row.completedRegistered),
  ]));

  const categories = workbook.addWorksheet("По направлениям");
  categories.columns = [
    { header: "Направление", width: 28 }, { header: "Мероприятий", width: 16 }, { header: "Записались", width: 16 },
    { header: "Пришли", width: 14 }, { header: "Не пришли", width: 14 }, { header: "Явка", width: 12 },
  ];
  categories.addRows(data.byCategory.map((row) => [
    row.name, row.events, row.registered, row.attended, row.missed, attendanceRate(row.attended, row.completedRegistered),
  ]));

  const groupsSheet = workbook.addWorksheet("Группы");
  groupsSheet.columns = [
    { header: "Группа", width: 20 }, { header: "Курс", width: 10 }, { header: "Студентов", width: 14 },
    { header: "Побывали", width: 14 }, { header: "Записались", width: 16 }, { header: "Пришли", width: 14 },
    { header: "Не пришли", width: 14 }, { header: "Явка", width: 12 }, { header: "Баллы", width: 14 },
  ];
  groupsSheet.addRows(groupRows.map((row) => [
    row.groupName,
    row.course,
    row.students,
    row.activeStudents,
    row.registered,
    row.attended,
    row.missed,
    attendanceRate(row.attended, row.completedRegistered),
    row.points,
  ]));

  const eventsSheet = workbook.addWorksheet("Топ мероприятий");
  eventsSheet.columns = [
    { header: "Мероприятие", width: 38 }, { header: "Дата", width: 16 }, { header: "Организатор", width: 28 },
    { header: "Записались", width: 16 }, { header: "Пришли", width: 14 }, { header: "Не пришли", width: 14 },
    { header: "Явка", width: 12 },
  ];
  eventsSheet.addRows(data.topEvents.map((row) => [
    row.title,
    new Intl.DateTimeFormat("ru-RU", { timeZone: env.APP_TIMEZONE, day: "2-digit", month: "2-digit", year: "numeric" }).format(row.startsAt),
    row.organizer,
    row.registered,
    row.attended,
    row.missed,
    attendanceRate(row.attended, row.completedRegistered),
  ]));

  const organizers = workbook.addWorksheet("Топ организаторов");
  organizers.columns = [
    { header: "Ответственный", width: 28 }, { header: "Подразделение", width: 30 }, { header: "Мероприятий", width: 16 },
    { header: "Записались", width: 16 }, { header: "Пришли", width: 14 }, { header: "Не пришли", width: 14 },
    { header: "Явка", width: 12 },
  ];
  organizers.addRows(data.topOrganizers.map((row) => [
    row.name,
    row.department ?? "",
    row.events,
    row.registered,
    row.attended,
    row.missed,
    attendanceRate(row.attended, row.completedRegistered),
  ]));

  return finishWorkbook(workbook, "Статистика РГУП Актив.xlsx");
}
