import type { Request, Response } from "express";
import { currentUser } from "../middleware/auth";
import * as authService from "../services/auth.service";
import { clearSessionCookieOptions, SESSION_COOKIE, sessionCookieOptions, verifySession } from "../utils/jwt";

const startSession = (res: Response, token: string) =>
  res.setHeader("Cache-Control", "private, no-store").cookie(SESSION_COOKIE, token, sessionCookieOptions);

/** POST /auth/register - создаёт студента и сразу входит */
export async function register(req: Request, res: Response) {
  const { user, token } = await authService.register(req.body);
  startSession(res, token);
  res.status(201).json(user);
}

/** POST /auth/login */
export async function login(req: Request, res: Response) {
  const { user, token } = await authService.login(req.body);
  startSession(res, token);
  res.json(user);
}

/** POST /auth/logout - работает и без сессии */
export async function logout(req: Request, res: Response) {
  const token: unknown = req.cookies?.[SESSION_COOKIE];
  const session = typeof token === "string" ? verifySession(token) : null;
  if (session) await authService.revokeSession(session.sessionId, session.userId);
  res.clearCookie(SESSION_COOKIE, clearSessionCookieOptions);
  res.status(204).end();
}

/** GET /auth/me */
export async function me(req: Request, res: Response) {
  res.json(await authService.getSessionUser(currentUser(req).id));
}
