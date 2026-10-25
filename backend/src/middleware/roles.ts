import type { RequestHandler } from "express";
import type { Role } from "../models/User";
import { HttpError } from "./error";

/** Пускает пользователей с любой из ролей; ставится после requireAuth: requireRole(Role.ORGANIZER) */
export const requireRole =
  (...roles: Role[]): RequestHandler =>
  (req, _res, next) => {
    if (!req.user) throw new HttpError(401, "Нужно войти");
    if (!req.user.roles.some((role) => roles.includes(role))) throw new HttpError(403, "Недостаточно прав");
    next();
  };
