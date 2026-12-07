import type { Request, RequestHandler } from "express";
import { HttpError } from "./error";

interface RateLimitOptions {
  windowMs: number;
  max: number;
  /** По чему считать попытки; по умолчанию - IP */
  key?: (req: Request) => string;
  message?: string;
}

/**
 * Ограничение частоты запросов в памяти процесса (один экземпляр backend).
 * Если backend станет несколько - перенести счётчики в Redis.
 */
export function rateLimit({ windowMs, max, key = (req) => req.ip ?? "unknown", message }: RateLimitOptions): RequestHandler {
  const hits = new Map<string, { count: number; resetAt: number }>();

  // Чистим истёкшие окна, чтобы Map не рос бесконечно
  setInterval(() => {
    const now = Date.now();
    for (const [k, entry] of hits) if (entry.resetAt <= now) hits.delete(k);
  }, windowMs).unref();

  return (req, res, next) => {
    const now = Date.now();
    const k = key(req);
    const entry = hits.get(k);
    if (!entry || entry.resetAt <= now) {
      if (hits.size >= 10000 && !entry) throw new HttpError(429, "Слишком много запросов. Попробуйте позже.");
      hits.set(k, { count: 1, resetAt: now + windowMs });
      return next();
    }
    entry.count += 1;
    if (entry.count > max) {
      res.setHeader("Retry-After", Math.ceil((entry.resetAt - now) / 1000));
      throw new HttpError(429, message ?? "Слишком много запросов. Попробуйте позже.");
    }
    next();
  };
}
