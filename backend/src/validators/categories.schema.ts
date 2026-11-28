import { z } from "zod";
import { HttpError } from "../middleware/error";

export const categoryOrganizerSearchSchema = z.object({
  q: z.string().trim().min(2, "Введите хотя бы 2 символа").max(100),
});

export const assignCategoryOrganizerSchema = z.strictObject({
  userId: z.uuid({ error: "Неверный идентификатор пользователя" }),
});

export function parseCategoryIdParam(value: unknown): string {
  const id = z.uuid().safeParse(value);
  if (!id.success) throw new HttpError(404, "Направление не найдено");
  return id.data;
}
