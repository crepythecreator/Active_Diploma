import type { CookieOptions } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env";

/** httpOnly-cookie с JWT сессии */
export const SESSION_COOKIE = "rgup_session";

const UNIT_SECONDS: Record<string, number> = { s: 1, m: 60, h: 3600, d: 86400 };

/** «7d» → 604800; число без единицы - секунды */
function toSeconds(value: string): number {
  const [, amount, unit = "s"] = value.match(/^(\d+)([smhd]?)$/) ?? [];
  return Number(amount) * UNIT_SECONDS[unit];
}

const SESSION_TTL_SECONDS = toSeconds(env.JWT_EXPIRES_IN);

/** В токене только id пользователя: роли и блокировка читаются из БД на каждом запросе (см. middleware/auth) */
export function signSession(userId: string): string {
  return jwt.sign({}, env.JWT_SECRET, { subject: userId, expiresIn: SESSION_TTL_SECONDS, algorithm: "HS256" });
}

/** id пользователя или null, если токен поддельный или истёк */
export function verifySession(token: string): string | null {
  try {
    const payload = jwt.verify(token, env.JWT_SECRET, { algorithms: ["HS256"] });
    return typeof payload === "object" && typeof payload.sub === "string" ? payload.sub : null;
  } catch {
    return null;
  }
}

// sameSite=lax: cookie не уходит с чужих сайтов в POST-запросах (защита от CSRF);
// фронт и API на одном домене (dev - прокси Vite, прод - nginx)
const baseCookie: CookieOptions = { httpOnly: true, secure: env.COOKIE_SECURE, sameSite: "lax", path: "/" };

export const sessionCookieOptions: CookieOptions = { ...baseCookie, maxAge: SESSION_TTL_SECONDS * 1000 };

/** Для clearCookie: те же параметры, без срока */
export const clearSessionCookieOptions: CookieOptions = baseCookie;
