import type { Role } from "../models/User";

declare global {
  namespace Express {
    interface Request {
      /** Текущий пользователь - ставит middleware requireAuth */
      user?: { id: string; roles: Role[]; sessionId: string };
    }
  }
}

export {};
