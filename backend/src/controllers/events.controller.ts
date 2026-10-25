import type { Request, Response } from "express";
import { currentUser } from "../middleware/auth";
import { parseOrThrow } from "../middleware/validate";
import * as eventsService from "../services/events.service";
import { eventsQuerySchema, parseEventId } from "../validators/events.schema";

/** GET /events — доска */
export async function listEvents(req: Request, res: Response) {
  const query = parseOrThrow(eventsQuerySchema, req.query);
  res.json(await eventsService.listEvents(query, currentUser(req).id));
}

/** GET /events/:id */
export async function getEvent(req: Request, res: Response) {
  res.json(await eventsService.getEvent(parseEventId(req.params.id), currentUser(req).id));
}
