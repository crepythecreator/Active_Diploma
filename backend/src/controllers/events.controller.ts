import type { Request, Response } from "express";
import { currentUser } from "../middleware/auth";
import { HttpError } from "../middleware/error";
import { parseOrThrow } from "../middleware/validate";
import * as eventsService from "../services/events.service";
import { eventIdSchema, eventsQuerySchema } from "../validators/events.schema";

/** GET /events — доска */
export async function listEvents(req: Request, res: Response) {
  const query = parseOrThrow(eventsQuerySchema, req.query);
  res.json(await eventsService.listEvents(query, currentUser(req).id));
}

/** GET /events/:id */
export async function getEvent(req: Request, res: Response) {
  const id = eventIdSchema.safeParse(req.params.id);
  if (!id.success) throw new HttpError(404, "Мероприятие не найдено");
  res.json(await eventsService.getEvent(id.data, currentUser(req).id));
}
