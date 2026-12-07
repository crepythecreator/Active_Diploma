import type { Request, RequestHandler } from "express";
import { findActiveUser } from "../services/auth.service";
import { SESSION_COOKIE, verifySession } from "../utils/jwt";
import { HttpError } from "./error";

/**
 * Пускает только вошедших: проверяет JWT из cookie и пользователя в БД.
 * Заблокированный или удалённый пользователь теряет сессию сразу, не дожидаясь истечения токена.
 */
export const requireAuth: RequestHandler = async (req, res, next) => {
  res.setHeader("Cache-Control", "private, no-store");
  const token: unknown = req.cookies?.[SESSION_COOKIE];
  const session = typeof token === "string" ? verifySession(token) : null;
  const user = session ? await findActiveUser(session.userId, session.sessionId) : null;
  if (!user || !session) throw new HttpError(401, "Нужно войти");
  req.user = { id: user.id, roles: user.roles, sessionId: session.sessionId };
  next();
};

/** Текущий пользователь в контроллере за requireAuth */
export function currentUser(req: Request): NonNullable<Request["user"]> {
  if (!req.user) throw new HttpError(401, "Нужно войти");
  return req.user;
}
