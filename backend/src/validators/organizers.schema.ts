import { z } from "zod";
import { HttpError } from "../middleware/error";

/** GET /organizers?q= — поиск организаторов для совместного редактирования. */
export const organizerSearchSchema = z.object({
  q: z.string().trim().min(2, "Введите хотя бы 2 символа").max(100),
});

/** POST /events/:id/editors */
export const addEventEditorSchema = z.strictObject({
  userId: z.uuid({ error: "Неверный идентификатор организатора" }),
});

export function parseOrganizerId(value: unknown): string {
  const id = z.uuid().safeParse(value);
  if (!id.success) throw new HttpError(404, "Организатор не найден");
  return id.data;
}
