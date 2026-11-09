import { z } from "zod";

// Те же правила проверяет фронт: frontend/src/features/auth-register/model/validateRegister.ts
const LOGIN_PATTERN = /^[a-zA-Z0-9._-]{3,64}$/;

// bcrypt учитывает только первые 72 байта пароля - длиннее не принимаем
export const password = z
  .string()
  .min(8, "Не меньше 8 символов")
  .refine((value) => Buffer.byteLength(value, "utf8") <= 72, "Слишком длинный пароль");

/** POST /auth/register - регистрация студента (роль STUDENT ставит сервис) */
export const registerSchema = z.object({
  firstName: z.string().trim().min(1, "Введите имя").max(100),
  lastName: z.string().trim().min(1, "Введите фамилию").max(100),
  email: z.string().trim().toLowerCase().max(255).pipe(z.email("Проверьте email")),
  login: z.string().trim().regex(LOGIN_PATTERN, "От 3 до 64 символов: латиница, цифры, точка, дефис, подчёркивание"),
  password,
  course: z.number().int().min(1, "Курс - от 1 до 6").max(6, "Курс - от 1 до 6"),
  groupName: z.string().trim().min(1, "Введите группу").max(50),
  // Без согласия на обработку персональных данных аккаунт не создаётся
  personalDataConsent: z.literal(true, { error: "Нужно согласие на обработку персональных данных" }),
});

/** POST /auth/login - identifier: email или логин */
export const loginSchema = z.object({
  identifier: z.string().trim().min(1, "Введите email или логин").max(255),
  password: z.string().min(1, "Введите пароль"),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
