import { z } from "zod";
import { HttpError } from "../middleware/error";

/** Длина сообщения участникам - уведомление, а не письмо */
export const MESSAGE_MAX = 1000;

/** POST /events/:id/notify - сообщение всем участникам */
export const notifyParticipantsSchema = z.strictObject({
  message: z.string().trim().min(1, "Напишите сообщение").max(MESSAGE_MAX, `Не длиннее ${MESSAGE_MAX} символов`),
});

export const reportProblemSchema = z.strictObject({
  message: z.string().trim().min(1, "Опишите проблему").max(MESSAGE_MAX, `Не длиннее ${MESSAGE_MAX} символов`),
});

/** :id уведомления; не UUID - «не найдено» */
export function parseNotificationId(value: unknown): string {
  const id = z.uuid().safeParse(value);
  if (!id.success) throw new HttpError(404, "Уведомление не найдено");
  return id.data;
}

export type NotifyParticipantsInput = z.infer<typeof notifyParticipantsSchema>;
