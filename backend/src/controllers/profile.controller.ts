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

/** PUT /profile/avatar - multipart: file (кадр), original (исходник, необязательно), crop (JSON); возвращает профиль */
export async function setAvatar(req: Request, res: Response) {
  const files = req.files as profileService.AvatarFiles | undefined;
  res.json(await profileService.setAvatar(currentUser(req).id, files, req.body?.crop));
}

/** DELETE /profile/avatar - возвращает обновлённый профиль */
export async function removeAvatar(req: Request, res: Response) {
  res.json(await profileService.removeAvatar(currentUser(req).id));
}
