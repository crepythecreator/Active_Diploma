import type { Request, Response } from "express";
import { currentUser } from "../middleware/auth";
import * as registrationsService from "../services/registrations.service";

/** GET /registrations/mine — история участия студента */
export async function listMine(req: Request, res: Response) {
  res.json(await registrationsService.listMine(currentUser(req).id));
}
