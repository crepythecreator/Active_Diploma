import type { Request, Response } from "express";
import { currentUser } from "../middleware/auth";
import * as eventsService from "../services/events.service";
import * as registrationsService from "../services/registrations.service";
import { parseEventId } from "../validators/events.schema";

/** GET /registrations/mine — история участия студента */
export async function listMine(req: Request, res: Response) {
  res.json(await registrationsService.listMine(currentUser(req).id));
}

/** POST /events/:id/register — в ответе обновлённое мероприятие (места, статус записи) */
export async function register(req: Request, res: Response) {
  const eventId = parseEventId(req.params.id);
  const userId = currentUser(req).id;
  await registrationsService.register(eventId, userId);
  res.status(201).json(await eventsService.getEvent(eventId, userId));
}

/** DELETE /events/:id/register — в ответе обновлённое мероприятие */
export async function cancel(req: Request, res: Response) {
  const eventId = parseEventId(req.params.id);
  const userId = currentUser(req).id;
  await registrationsService.cancel(eventId, userId);
  res.json(await eventsService.getEvent(eventId, userId));
}
