import ExcelJS from "exceljs";
import { AppDataSource } from "../config/data-source";
import { env } from "../config/env";
import { HttpError } from "../middleware/error";
import { Event, EventStatus } from "../models/Event";
import { EventRegistration, RegistrationStatus } from "../models/EventRegistration";
import { listForEvent, type StudentBriefDto } from "./studentOrganizers.service";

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

/** Нумерованный список в ячейке: «1. Иванов Иван, ИВТ-21» */
const studentLines = (students: StudentBriefDto[]) =>
  students.map((s, i) => `${i + 1}. ${s.lastName} ${s.firstName}${s.groupName ? `, ${s.groupName}` : ""}`).join("\n");

/** Отчёт по завершённому мероприятию: один лист, одна строка; участники - кто пришёл */
export async function eventReport(eventId: string, organizerId: string): Promise<EventReport> {
  const event = await AppDataSource.getRepository(Event).findOne({
    where: { id: eventId, organizer: { id: organizerId } },
    relations: { organizer: { organizerProfile: true } },
  });
  if (!event) throw new HttpError(404, "Мероприятие не найдено");
  if (event.status !== EventStatus.COMPLETED) throw new HttpError(409, "Отчёт доступен после завершения мероприятия");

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
    "",
  ]);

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
  return { fileName: `Отчёт - ${event.title}.xlsx`, buffer };
}
