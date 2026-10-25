import type { Request, RequestHandler } from "express";
import { findActiveUser } from "../services/auth.service";
import { clearSessionCookieOptions, SESSION_COOKIE, verifySession } from "../utils/jwt";
import { HttpError } from "./error";

/**
 * Пускает только вошедших: проверяет JWT из cookie и пользователя в БД.
 * Заблокированный или удалённый пользователь теряет сессию сразу, не дожидаясь истечения токена.
 */
export const requireAuth: RequestHandler = async (req, res, next) => {
  const token: unknown = req.cookies?.[SESSION_COOKIE];
  const userId = typeof token === "string" ? verifySession(token) : null;
  const user = userId ? await findActiveUser(userId) : null;
  if (!user) {
    if (token) res.clearCookie(SESSION_COOKIE, clearSessionCookieOptions);
    throw new HttpError(401, "Нужно войти");
  }
  req.user = { id: user.id, roles: user.roles };
  next();
};

/** Текущий пользователь в контроллере за requireAuth */
export function currentUser(req: Request): NonNullable<Request["user"]> {
  if (!req.user) throw new HttpError(401, "Нужно войти");
  return req.user;
}
