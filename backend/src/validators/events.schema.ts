import { z } from "zod";
import { HttpError } from "../middleware/error";
import { EventFormat } from "../models/Event";

/** GET /events — фильтры доски; всё необязательно, пустые строки считаются отсутствием фильтра */
export const eventsQuerySchema = z.object({
  q: z.string().trim().max(200).optional().transform((v) => v || undefined),
  categoryId: z.uuid("Неизвестная категория").optional(),
  format: z.enum(EventFormat).optional(),
  dateFrom: z.coerce.date({ error: "Некорректная дата" }).optional(),
  dateTo: z.coerce.date({ error: "Некорректная дата" }).optional(),
  sort: z.enum(["date_asc", "date_desc"]).default("date_asc"),
});

/** :id мероприятия; не UUID — сразу «не найдено», без запроса в БД */
export const eventIdSchema = z.uuid();

export function parseEventId(value: unknown): string {
  const id = eventIdSchema.safeParse(value);
  if (!id.success) throw new HttpError(404, "Мероприятие не найдено");
  return id.data;
}

export type EventsQuery = z.infer<typeof eventsQuerySchema>;
