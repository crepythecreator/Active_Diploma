export interface RegisterValues {
  firstName: string;
  lastName: string;
  email: string;
  login: string;
  /** "" - не выбран, иначе "1"–"6" */
  course: string;
  groupName: string;
  password: string;
  passwordConfirm: string;
  /** Согласие на обработку персональных данных - без него аккаунт не создаётся */
  personalDataConsent: boolean;
}

export type RegisterErrors = Partial<Record<keyof RegisterValues, string>>;

// Те же правила, что в backend/src/validators/auth.schema.ts
export const LOGIN_PATTERN = /^[a-zA-Z0-9._-]{3,64}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const PASSWORD_MIN = 8;
// bcrypt учитывает только первые 72 байта
const PASSWORD_MAX = 72;

export function validateRegister(v: RegisterValues): RegisterErrors {
  const e: RegisterErrors = {};

  if (!v.firstName.trim()) e.firstName = "Введите имя";
  else if (v.firstName.trim().length > 100) e.firstName = "Не длиннее 100 символов";

  if (!v.lastName.trim()) e.lastName = "Введите фамилию";
  else if (v.lastName.trim().length > 100) e.lastName = "Не длиннее 100 символов";

  if (!v.email.trim()) e.email = "Введите email";
  else if (!EMAIL_PATTERN.test(v.email.trim()) || v.email.length > 255) e.email = "Проверьте email: например, student@example.com";

  if (!v.login.trim()) e.login = "Придумайте логин";
  else if (!LOGIN_PATTERN.test(v.login.trim())) e.login = "От 3 до 64 символов: латиница, цифры, точка, дефис, подчёркивание";

  if (!v.course) e.course = "Выберите курс";

  if (!v.groupName.trim()) e.groupName = "Введите группу";
  else if (v.groupName.trim().length > 50) e.groupName = "Не длиннее 50 символов";

  if (!v.password) e.password = "Придумайте пароль";
  else if (v.password.length < PASSWORD_MIN) e.password = `Не меньше ${PASSWORD_MIN} символов`;
  else if (new TextEncoder().encode(v.password).length > PASSWORD_MAX) e.password = "Слишком длинный пароль";

  if (!v.passwordConfirm) e.passwordConfirm = "Повторите пароль";
  else if (v.passwordConfirm !== v.password) e.passwordConfirm = "Пароли не совпадают";

  if (!v.personalDataConsent) e.personalDataConsent = "Нужно согласие на обработку персональных данных";

  return e;
}
