import type { Request, Response } from "express";
import { currentUser } from "../middleware/auth";
import * as profileService from "../services/profile.service";

/** GET /profile */
export async function getProfile(req: Request, res: Response) {
  res.json(await profileService.getProfile(currentUser(req).id));
}

/** PATCH /profile - возвращает обновлённый профиль */
export async function updateProfile(req: Request, res: Response) {
  res.json(await profileService.updateProfile(currentUser(req).id, req.body));
}

/** POST /profile/password */
export async function changePassword(req: Request, res: Response) {
  await profileService.changePassword(currentUser(req).id, req.body);
  res.status(204).end();
}
