import type { Request, Response } from "express";
import { currentUser } from "../middleware/auth";
import * as authService from "../services/auth.service";
import { clearSessionCookieOptions, SESSION_COOKIE, sessionCookieOptions, signSession } from "../utils/jwt";

const startSession = (res: Response, userId: string) => res.cookie(SESSION_COOKIE, signSession(userId), sessionCookieOptions);

/** POST /auth/register - создаёт студента и сразу входит */
export async function register(req: Request, res: Response) {
  const user = await authService.register(req.body);
  startSession(res, user.id);
  res.status(201).json(user);
}

/** POST /auth/login */
export async function login(req: Request, res: Response) {
  const user = await authService.login(req.body);
  startSession(res, user.id);
  res.json(user);
}

/** POST /auth/logout - работает и без сессии */
export function logout(_req: Request, res: Response) {
  res.clearCookie(SESSION_COOKIE, clearSessionCookieOptions);
  res.status(204).end();
}

/** GET /auth/me */
export async function me(req: Request, res: Response) {
  res.json(await authService.getSessionUser(currentUser(req).id));
}
