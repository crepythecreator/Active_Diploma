import type { Request, Response } from "express";
import { currentUser } from "../middleware/auth";
import { parseOrThrow } from "../middleware/validate";
import * as eventEditorsService from "../services/eventEditors.service";
import { parseEventId } from "../validators/events.schema";
import { organizerSearchSchema, parseOrganizerId } from "../validators/organizers.schema";

export async function searchOrganizers(req: Request, res: Response) {
  const { q } = parseOrThrow(organizerSearchSchema, req.query);
  res.json(await eventEditorsService.searchOrganizers(q));
}

export async function listEventEditors(req: Request, res: Response) {
  res.json(await eventEditorsService.list(parseEventId(req.params.id), currentUser(req).id));
}

export async function addEventEditor(req: Request, res: Response) {
  res.json(await eventEditorsService.add(parseEventId(req.params.id), currentUser(req).id, req.body.userId));
}

export async function removeEventEditor(req: Request, res: Response) {
  res.json(
    await eventEditorsService.remove(parseEventId(req.params.id), currentUser(req).id, parseOrganizerId(req.params.userId)),
  );
}
