export type Role = "STUDENT" | "ORGANIZER" | "ADMIN";

/** Текущий пользователь (ответ GET /auth/me) */
export interface SessionUser {
  id: string;
  email: string;
  login: string;
  firstName: string;
  lastName: string;
  roles: Role[];
}

export interface LoginRequest {
  /** email или логин */
  identifier: string;
  password: string;
}
