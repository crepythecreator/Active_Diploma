import type { NextFunction, Request, Response } from "express";
import { currentUser } from "../middleware/auth";
import * as profileService from "../services/profile.service";
import { SESSION_COOKIE, sessionCookieOptions } from "../utils/jwt";
import { AVATARS_DIR } from "../services/uploadStorage.service";
import { HttpError } from "../middleware/error";

/** GET /profile */
export async function getProfile(req: Request, res: Response) {
  res.json(await profileService.getProfile(currentUser(req).id));
}

export async function getAvatarOriginal(req: Request, res: Response, next: NextFunction) {
  const name = await profileService.getAvatarOriginal(currentUser(req).id);
  res.sendFile(name, { root: AVATARS_DIR, cacheControl: false }, (error) => {
    if (error) next("status" in error && error.status === 404 ? new HttpError(404, "Исходник фото не найден") : error);
  });
}

/** PATCH /profile - возвращает обновлённый профиль */
export async function updateProfile(req: Request, res: Response) {
  res.json(await profileService.updateProfile(currentUser(req).id, req.body));
}

/** POST /profile/password */
export async function changePassword(req: Request, res: Response) {
  const { id, sessionId } = currentUser(req);
  const token = await profileService.changePassword(id, sessionId, req.body);
  res.cookie(SESSION_COOKIE, token, sessionCookieOptions);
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
