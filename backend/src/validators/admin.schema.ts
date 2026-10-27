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

/** Период статистики: по дате начала мероприятия, [from, to); без границ - всё время */
export const statsPeriodSchema = z.object({
  from: z.coerce.date({ error: "Некорректная дата" }).optional(),
  to: z.coerce.date({ error: "Некорректная дата" }).optional(),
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
export type StatsPeriod = z.infer<typeof statsPeriodSchema>;
export type GroupStudentsQuery = z.infer<typeof groupStudentsQuerySchema>;
