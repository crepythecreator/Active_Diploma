import { isAxiosError } from "axios";
import { http } from "@/shared/api";
import type { EventType } from "../model/types";

export type EventReportField =
  | "title"
  | "category"
  | "dates"
  | "format"
  | "location"
  | "organizer"
  | "responsible"
  | "points"
  | "price"
  | "attendeeCount"
  | "participants"
  | "studentOrganizers"
  | "achievements"
  | "question"
  | "voterCount"
  | "results"
  | "votes";

export interface EventReportFieldGroup {
  title: string;
  fields: { value: EventReportField; label: string }[];
}

export interface EventReportPreview {
  columns: { field: EventReportField; header: string; value: string | number }[];
}

const EVENT_GROUPS: EventReportFieldGroup[] = [
  {
    title: "О мероприятии",
    fields: [
      { value: "title", label: "Название" },
      { value: "category", label: "Категория" },
      { value: "dates", label: "Дата проведения" },
      { value: "format", label: "Формат" },
      { value: "location", label: "Место проведения" },
      { value: "points", label: "Баллы" },
      { value: "price", label: "Стоимость участия" },
    ],
  },
  {
    title: "Организаторы",
    fields: [
      { value: "organizer", label: "Подразделение-организатор" },
      { value: "responsible", label: "Ответственный" },
      { value: "studentOrganizers", label: "Организаторы-студенты" },
    ],
  },
  {
    title: "Участники и итоги",
    fields: [
      { value: "attendeeCount", label: "Количество участников" },
      { value: "participants", label: "Список участников" },
      { value: "achievements", label: "Достижения и призёры" },
    ],
  },
];

const POLL_GROUPS: EventReportFieldGroup[] = [
  {
    title: "О голосовании",
    fields: [
      { value: "title", label: "Название" },
      { value: "category", label: "Категория" },
      { value: "dates", label: "Сроки" },
      { value: "question", label: "Вопрос" },
    ],
  },
  {
    title: "Организаторы",
    fields: [
      { value: "organizer", label: "Подразделение-организатор" },
      { value: "responsible", label: "Ответственный" },
    ],
  },
  {
    title: "Итоги",
    fields: [
      { value: "voterCount", label: "Количество проголосовавших" },
      { value: "results", label: "Результаты по вариантам" },
      { value: "votes", label: "Поимённые голоса" },
    ],
  },
];

export function eventReportFieldGroups(type: EventType, anonymous = false): EventReportFieldGroup[] {
  if (type === "EVENT") return EVENT_GROUPS;
  return POLL_GROUPS.map((group) => ({
    ...group,
    fields: anonymous ? group.fields.filter((field) => field.value !== "votes") : group.fields,
  }));
}

export const DEFAULT_EVENT_REPORT_FIELDS: Record<EventType, EventReportField[]> = {
  EVENT: ["title", "dates", "organizer", "responsible", "participants", "studentOrganizers", "achievements"],
  POLL: ["title", "dates", "organizer", "responsible", "question", "voterCount", "results", "votes"],
};

/**
 * Отчёт по завершённому мероприятию (.xlsx) - файлом, мимо кэша RTK Query (Blob в store не кладём).
 * Ошибка - текст сервера («Отчёт доступен после завершения мероприятия») или общий.
 */
export async function fetchEventReport(eventId: string, fields: EventReportField[]): Promise<Blob> {
  try {
    const response = await http.post<Blob>(`/events/${eventId}/report`, { fields }, { responseType: "blob", timeout: 60_000 });
    return response.data;
  } catch (error) {
    // При responseType: "blob" тело ошибки - тоже Blob с JSON внутри
    const body = isAxiosError(error) && error.response?.data instanceof Blob ? await error.response.data.text() : "";
    let message = "Не удалось скачать отчёт. Попробуйте ещё раз.";
    try {
      message = (JSON.parse(body) as { message?: string }).message ?? message;
    } catch {
      // не JSON - общий текст
    }
    throw new Error(message);
  }
}

export async function fetchEventReportPreview(eventId: string, fields: EventReportField[]): Promise<EventReportPreview> {
  const response = await http.post<EventReportPreview>(`/events/${eventId}/report/preview`, { fields });
  return response.data;
}
