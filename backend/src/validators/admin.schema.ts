import { z } from "zod";
import { HttpError } from "../middleware/error";
import { Role } from "../models/User";

/** GET /admin/users - поиск по имени, логину, почте или группе; фильтр по роли; страницы по 30 */
export const adminUsersQuerySchema = z.object({
  q: z.string().trim().max(200).optional().transform((v) => v || undefined),
  role: z.enum(Role).optional(),
  page: z.coerce.number().int().min(1).default(1),
});

/** PATCH /admin/users/:id - любые из полей */
export const updateUserSchema = z.strictObject({
  roles: z
    .array(z.enum(Role, { error: "Неизвестная роль" }))
    .min(1, "Оставьте хотя бы одну роль")
    .transform((roles) => [...new Set(roles)])
    .optional(),
  isBlocked: z.boolean().optional(),
  department: z.string().trim().min(1, "Укажите подразделение").max(255).optional(),
});

/** PATCH /admin/categories/:id — назначить ответственного или снять назначение. */
export const updateCategoryResponsibleSchema = z.strictObject({
  responsibleId: z.uuid({ error: "Неверный идентификатор организатора" }).nullable(),
});

/** GET /admin/organizers?q= — кандидаты в ответственные. */
export const adminOrganizerSearchSchema = z.object({
  q: z.string().trim().min(2, "Введите хотя бы 2 символа").max(100),
});

export function parseCategoryIdParam(value: unknown): string {
  const id = z.uuid().safeParse(value);
  if (!id.success) throw new HttpError(404, "Направление не найдено");
  return id.data;
}

/** Период статистики: по дате начала мероприятия, [from, to); без границ - всё время */
export const statsPeriodSchema = z.object({
  from: z.coerce.date({ error: "Некорректная дата" }).optional(),
  to: z.coerce.date({ error: "Некорректная дата" }).optional(),
});

export const ADMIN_STATS_REPORT_FIELDS = [
  "student",
  "email",
  "group",
  "course",
  "points",
  "registered",
  "attended",
  "missed",
  "canceled",
  "attendanceRate",
  "pointsAwarded",
] as const;

/** Настраиваемый отчёт по студентам: период плюс необязательный срез по курсу, группе или студенту. */
export const adminStatsReportSchema = z.strictObject({
  fields: z
    .array(z.enum(ADMIN_STATS_REPORT_FIELDS))
    .min(1, "Выберите хотя бы одно поле")
    .max(ADMIN_STATS_REPORT_FIELDS.length)
    .refine((fields) => new Set(fields).size === fields.length, "Поля отчёта не должны повторяться"),
  from: z.coerce.date({ error: "Некорректная дата" }).optional(),
  to: z.coerce.date({ error: "Некорректная дата" }).optional(),
  course: z.number().int().min(1).max(6).optional(),
  group: z.string().trim().min(1).max(50).optional(),
  studentId: z.uuid({ error: "Неверный идентификатор студента" }).optional(),
});

/** GET /admin/stats/students - студенты группы */
export const groupStudentsQuerySchema = statsPeriodSchema.extend({
  group: z.string().trim().min(1, "Укажите группу").max(50),
});

/** :id пользователя; не UUID - «не найден» */
export function parseUserIdParam(value: unknown): string {
  const id = z.uuid().safeParse(value);
  if (!id.success) throw new HttpError(404, "Пользователь не найден");
  return id.data;
}

export type AdminUsersQuery = z.infer<typeof adminUsersQuerySchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type UpdateCategoryResponsibleInput = z.infer<typeof updateCategoryResponsibleSchema>;
export type StatsPeriod = z.infer<typeof statsPeriodSchema>;
export type AdminStatsReportInput = z.infer<typeof adminStatsReportSchema>;
export type AdminStatsReportField = AdminStatsReportInput["fields"][number];
export type GroupStudentsQuery = z.infer<typeof groupStudentsQuerySchema>;
