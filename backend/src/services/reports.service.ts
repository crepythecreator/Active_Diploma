import ExcelJS from "exceljs";
import { AppDataSource } from "../config/data-source";
import { env } from "../config/env";
import { HttpError } from "../middleware/error";
import { Event, EventStatus, EventType } from "../models/Event";
import { EventRegistration, RegistrationStatus } from "../models/EventRegistration";
import { pollResults } from "./polls.service";
import { placesOf } from "./winners.service";
import { listForEvent, type StudentBriefDto } from "./studentOrganizers.service";
import { assertCanManageEvent } from "./eventAccess.service";

/** Колонки отчёта - как в форме вуза; «Достижения» организатор заполняет сам */
const COLUMNS = [
  { header: "Мероприятие", width: 36 },
  { header: "Дата", width: 14 },
  { header: "Организатор", width: 28 },
  { header: "Ответственный", width: 26 },
  { header: "Участники-студенты", width: 44 },
  { header: "Организаторы-студенты", width: 44 },
  { header: "Достижения", width: 30 },
];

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

/** Отчёт по завершённому мероприятию: один лист, одна строка; участники - кто пришёл */
export async function eventReport(eventId: string, organizerId: string): Promise<EventReport> {
  const event = await AppDataSource.getRepository(Event).findOne({
    where: { id: eventId },
    relations: { organizer: { organizerProfile: true } },
  });
  await assertCanManageEvent(event, organizerId);
  if (!event) throw new HttpError(404, "Мероприятие не найдено");
  if (event.status !== EventStatus.COMPLETED) throw new HttpError(409, "Отчёт доступен после завершения мероприятия");
  if (event.type === EventType.POLL) return pollReport(event);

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
  sheet.columns = COLUMNS;
  sheet.addRow([
    event.title,
    // У завершённого даты есть всегда (CHECK в Event)
    formatDates(event.startsAt!, event.endsAt!),
    event.organizer.organizerProfile?.department ?? "",
    `${event.organizer.lastName} ${event.organizer.firstName}`,
    studentLines(participants),
    studentLines(team),
    achievementLines(places),
  ]);

  return finish(workbook, sheet, `Отчёт - ${event.title}.xlsx`);
}

/** Колонки отчёта по голосованию; «Голоса» - только у открытого */
const POLL_COLUMNS = [
  { header: "Голосование", width: 36 },
  { header: "Даты", width: 26 },
  { header: "Организатор", width: 28 },
  { header: "Ответственный", width: 26 },
  { header: "Вопрос", width: 36 },
  { header: "Проголосовали", width: 14 },
  { header: "Результаты", width: 44 },
];

const percent = (part: number, total: number) => (total > 0 ? Math.round((part / total) * 100) : 0);

/**
 * Отчёт по завершённому голосованию: один лист, одна строка, как у мероприятия. Результаты - нумерованным
 * списком «Вариант - 12 (40%)» (доля - от проголосовавших). У открытого - ещё колонка «Голоса» поимённо.
 */
async function pollReport(event: Event): Promise<EventReport> {
  const results = await pollResults(event.id, event.organizer.id, env.APP_TIMEZONE);
  const textOf = new Map(results.options.map((o) => [o.id, o.text]));

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Отчёт");
  sheet.columns = results.voters ? [...POLL_COLUMNS, { header: "Голоса", width: 60 }] : POLL_COLUMNS;
  sheet.addRow([
    event.title,
    formatDates(event.startsAt!, event.endsAt!),
    event.organizer.organizerProfile?.department ?? "",
    `${event.organizer.lastName} ${event.organizer.firstName}`,
    event.poll?.question ?? "",
    results.votersCount,
    results.options
      .map((o, i) => `${i + 1}. ${o.text} - ${o.votes} (${percent(o.votes, results.votersCount)}%)`)
      .join("\n"),
    ...(results.voters
      ? [
          results.voters
            .map(
              (v, i) =>
                `${i + 1}. ${v.lastName} ${v.firstName}${v.groupName ? `, ${v.groupName}` : ""} - ` +
                v.optionIds.map((id) => textOf.get(id) ?? "").join("; "),
            )
            .join("\n"),
        ]
      : []),
  ]);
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
