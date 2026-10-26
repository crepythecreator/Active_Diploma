export interface PasswordValues {
  currentPassword: string;
  newPassword: string;
  newPasswordConfirm: string;
}

export type PasswordErrors = Partial<Record<keyof PasswordValues, string>>;

// Те же правила, что в backend/src/validators/auth.schema.ts
export const PASSWORD_MIN = 8;
// bcrypt учитывает только первые 72 байта
const PASSWORD_MAX = 72;

export function validatePassword(v: PasswordValues): PasswordErrors {
  const e: PasswordErrors = {};
  if (!v.currentPassword) e.currentPassword = "Введите текущий пароль";

  if (!v.newPassword) e.newPassword = "Придумайте новый пароль";
  else if (v.newPassword.length < PASSWORD_MIN) e.newPassword = `Не меньше ${PASSWORD_MIN} символов`;
  else if (new TextEncoder().encode(v.newPassword).length > PASSWORD_MAX) e.newPassword = "Слишком длинный пароль";
  else if (v.newPassword === v.currentPassword) e.newPassword = "Совпадает с текущим";

  if (!v.newPasswordConfirm) e.newPasswordConfirm = "Повторите новый пароль";
  else if (v.newPasswordConfirm !== v.newPassword) e.newPasswordConfirm = "Пароли не совпадают";
  return e;
}
