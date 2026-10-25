import type { Request, Response } from "express";
import { currentUser } from "../middleware/auth";
import * as notificationsService from "../services/notifications.service";
import { parseEventId } from "../validators/events.schema";
import { parseNotificationId } from "../validators/notifications.schema";

/** GET /notifications — свои, новые сверху */
export async function listMine(req: Request, res: Response) {
  res.json(await notificationsService.listMine(currentUser(req).id));
}

/** PATCH /notifications/:id/read */
export async function markRead(req: Request, res: Response) {
  await notificationsService.markRead(parseNotificationId(req.params.id), currentUser(req).id);
  res.status(204).end();
}

/** POST /notifications/read-all */
export async function markAllRead(req: Request, res: Response) {
  await notificationsService.markAllRead(currentUser(req).id);
  res.status(204).end();
}

/** POST /events/:id/notify — ORGANIZER: сообщение всем участникам своего мероприятия */
export async function notifyParticipants(req: Request, res: Response) {
  res.status(201).json(await notificationsService.notifyParticipants(parseEventId(req.params.id), currentUser(req).id, req.body.message));
}
