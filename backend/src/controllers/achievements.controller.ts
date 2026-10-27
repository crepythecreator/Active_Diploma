import type { Request, Response } from "express";
import { currentUser } from "../middleware/auth";
import * as achievementsService from "../services/achievements.service";

/** GET /achievements/mine - STUDENT */
export async function listMine(req: Request, res: Response) {
  res.json(await achievementsService.listForStudent(currentUser(req).id));
}
