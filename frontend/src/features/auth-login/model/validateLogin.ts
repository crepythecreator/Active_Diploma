export interface LoginValues {
  /** email или логин */
  identifier: string;
  password: string;
}

export type LoginErrors = Partial<Record<keyof LoginValues, string>>;

/** Проверка до отправки: только заполненность - остальное решает сервер («неверный логин или пароль») */
export function validateLogin(values: LoginValues): LoginErrors {
  const errors: LoginErrors = {};
  if (!values.identifier.trim()) errors.identifier = "Введите email или логин";
  if (!values.password) errors.password = "Введите пароль";
  return errors;
}
