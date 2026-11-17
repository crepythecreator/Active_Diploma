import ExcelJS from "exceljs";
import { AppDataSource } from "../config/data-source";
import { env } from "../config/env";
import { HttpError } from "../middleware/error";
import { Event, EventFormat, EventStatus, EventType } from "../models/Event";
import { EventRegistration, RegistrationStatus } from "../models/EventRegistration";
import { Role } from "../models/User";
import type { EventReportField } from "../validators/events.schema";
import { pollResults } from "./polls.service";
import { placesOf } from "./winners.service";
import { listForEvent, type StudentBriefDto } from "./studentOrganizers.service";
import { assertCanManageEvent } from "./eventAccess.service";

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

/** Отчёт по завершённому мероприятию: один лист, одна строка; участники - кто пришёл */
export async function eventReport(
  eventId: string,
  actorId: string,
  roles: Role[],
  requestedFields?: EventReportField[],
): Promise<EventReport> {
  const event = await AppDataSource.getRepository(Event).findOne({
    where: { id: eventId },
    relations: { organizer: { organizerProfile: true }, category: true },
  });
  if (!roles.includes(Role.ADMIN)) await assertCanManageEvent(event, actorId);
  if (!event) throw new HttpError(404, "Мероприятие не найдено");
  if (event.status !== EventStatus.COMPLETED) throw new HttpError(409, "Отчёт доступен после завершения мероприятия");
  if (event.type === EventType.POLL) return pollReport(event, requestedFields);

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

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Отчёт");
  setColumns(sheet, selected, EVENT_COLUMNS);
  const values: Partial<Record<EventReportField, string | number>> = {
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
  sheet.addRow(selected.map((field) => values[field] ?? ""));

  return finish(workbook, sheet, `Отчёт - ${event.title}.xlsx`);
}

const percent = (part: number, total: number) => (total > 0 ? Math.round((part / total) * 100) : 0);

/**
 * Отчёт по завершённому голосованию: один лист, одна строка, как у мероприятия. Результаты - нумерованным
 * списком «Вариант - 12 (40%)» (доля - от проголосовавших). У открытого - ещё колонка «Голоса» поимённо.
 */
async function pollReport(event: Event, requestedFields?: EventReportField[]): Promise<EventReport> {
  const results = await pollResults(event.id, event.organizer.id, env.APP_TIMEZONE);
  const availableColumns = results.voters ? POLL_COLUMNS : { ...POLL_COLUMNS, votes: undefined };
  const defaults = results.voters ? DEFAULT_POLL_FIELDS : DEFAULT_POLL_FIELDS.filter((field) => field !== "votes");
  const selected = selectFields(requestedFields, availableColumns, defaults);
  const textOf = new Map(results.options.map((o) => [o.id, o.text]));

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Отчёт");
  setColumns(sheet, selected, availableColumns);
  const values: Partial<Record<EventReportField, string | number>> = {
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
  sheet.addRow(selected.map((field) => values[field] ?? ""));
  return finish(workbook, sheet, `Итоги голосования - ${event.title}.xlsx`);
}

/** Оформление листа (рамки, шапка, закреплённая первая строка) и файл */
async function finish(workbook: ExcelJS.Workbook, sheet: ExcelJS.Worksheet, fileName: string): Promise<EventReport> {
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

  const buffer = Buffer.from(await workbook.xlsx.writeBuffer());
  return { fileName, buffer };
}
