import type { Request, Response } from "express";
import { currentUser } from "../middleware/auth";
import * as eventsService from "../services/events.service";
import * as registrationsService from "../services/registrations.service";
import type { AttendanceStatus } from "../models/EventRegistration";
import { parseEventId, parseUserId } from "../validators/events.schema";

/** GET /registrations/mine - история участия студента */
export async function listMine(req: Request, res: Response) {
  res.json(await registrationsService.listMine(currentUser(req).id));
}

/** POST /events/:id/register - в ответе обновлённое мероприятие (места, статус записи) */
export async function register(req: Request, res: Response) {
  const eventId = parseEventId(req.params.id);
  const userId = currentUser(req).id;
  await registrationsService.register(eventId, userId);
  res.status(201).json(await eventsService.getEvent(eventId, userId));
}

/** DELETE /events/:id/register - в ответе обновлённое мероприятие */
export async function cancel(req: Request, res: Response) {
  const eventId = parseEventId(req.params.id);
  const userId = currentUser(req).id;
  await registrationsService.cancel(eventId, userId);
  res.json(await eventsService.getEvent(eventId, userId));
}

/** GET /events/:id/registrations - ORGANIZER, своё мероприятие */
export async function listParticipants(req: Request, res: Response) {
  res.json(await registrationsService.listParticipants(parseEventId(req.params.id), currentUser(req).id));
}

/** PATCH /events/:id/registrations/:userId - ORGANIZER: пришёл, не пришёл или снять отметку */
export async function setAttendance(req: Request, res: Response) {
  const status = req.body.status as AttendanceStatus;
  res.json(
    await registrationsService.setAttendance(parseEventId(req.params.id), parseUserId(req.params.userId), currentUser(req).id, status),
  );
}

/** PATCH /events/:id/registrations - ORGANIZER: отметить посещение (или снять) сразу нескольким */
export async function setAttendanceMany(req: Request, res: Response) {
  const status = req.body.status as AttendanceStatus;
  res.json(
    await registrationsService.setAttendanceMany(parseEventId(req.params.id), req.body.userIds, currentUser(req).id, status),
  );
}
