import { isAxiosError } from "axios";
import { http } from "@/shared/api";
import type { StatsPeriodRange } from "../model/types";

export type AdminStatsReportField =
  | "student"
  | "email"
  | "group"
  | "course"
  | "points"
  | "registered"
  | "attended"
  | "missed"
  | "canceled"
  | "attendanceRate"
  | "pointsAwarded";

export interface AdminStatsReportInput extends StatsPeriodRange {
  fields: AdminStatsReportField[];
  course?: number;
  group?: string;
  studentId?: string;
}

export interface AdminStatsReportPreview {
  columns: { field: AdminStatsReportField; header: string }[];
  rows: (string | number)[][];
  total: number;
}

export const ADMIN_STATS_REPORT_GROUPS: {
  title: string;
  fields: { value: AdminStatsReportField; label: string }[];
}[] = [
  {
    title: "Студент",
    fields: [
      { value: "student", label: "Фамилия и имя" },
      { value: "email", label: "Электронная почта" },
      { value: "group", label: "Группа" },
      { value: "course", label: "Курс" },
      { value: "points", label: "Баллы всего" },
    ],
  },
  {
    title: "Активность за период",
    fields: [
      { value: "registered", label: "Записи" },
      { value: "attended", label: "Посещения" },
      { value: "missed", label: "Пропуски" },
      { value: "canceled", label: "Отмены записей" },
      { value: "attendanceRate", label: "Явка" },
      { value: "pointsAwarded", label: "Баллы за период" },
    ],
  },
];

export const ADMIN_STATS_REPORT_FIELDS = ADMIN_STATS_REPORT_GROUPS.flatMap((group) =>
  group.fields.map((field) => field.value),
);

export const DEFAULT_ADMIN_STATS_REPORT_FIELDS: AdminStatsReportField[] = [
  "student",
  "group",
  "course",
  "registered",
  "attended",
  "missed",
  "attendanceRate",
  "pointsAwarded",
];

async function reportError(error: unknown): Promise<Error> {
  const body = isAxiosError(error) && error.response?.data instanceof Blob ? await error.response.data.text() : "";
  let message = "Не удалось сформировать отчёт по статистике.";
  try {
    message = (JSON.parse(body) as { message?: string }).message ?? message;
  } catch {
    if (isAxiosError(error) && typeof error.response?.data?.message === "string") {
      message = error.response.data.message;
    }
  }
  return new Error(message);
}

/** Настраиваемый административный отчёт по студентам. */
export async function fetchAdminStatsReport(input: AdminStatsReportInput): Promise<Blob> {
  try {
    const response = await http.post<Blob>("/admin/stats/report", input, { responseType: "blob", timeout: 60_000 });
    return response.data;
  } catch (error) {
    throw await reportError(error);
  }
}

/** Реальные первые строки административного отчёта до скачивания. */
export async function fetchAdminStatsReportPreview(input: AdminStatsReportInput): Promise<AdminStatsReportPreview> {
  try {
    const response = await http.post<AdminStatsReportPreview>("/admin/stats/report/preview", input);
    return response.data;
  } catch (error) {
    throw await reportError(error);
  }
}
