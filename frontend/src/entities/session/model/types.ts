export type Role = "STUDENT" | "ORGANIZER" | "ADMIN";

/** Текущий пользователь (ответ GET /auth/me) */
export interface SessionUser {
  id: string;
  email: string;
  login: string;
  firstName: string;
  lastName: string;
  roles: Role[];
  /** Фото профиля; null - инициалы */
  avatarUrl: string | null;
}

export interface LoginRequest {
  /** email или логин */
  identifier: string;
  password: string;
}

/** Регистрация студента; роль STUDENT ставит сервер, остальные выдаёт админ */
export interface RegisterRequest {
  firstName: string;
  lastName: string;
  email: string;
  login: string;
  password: string;
  /** 1–6 */
  course: number;
  groupName: string;
  /** Согласие на обработку персональных данных - сервер принимает только true */
  personalDataConsent: true;
}
