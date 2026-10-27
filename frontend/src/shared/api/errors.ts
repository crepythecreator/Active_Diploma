import type { HttpError } from "./axiosBaseQuery";

/**
 * Ответ API с ошибкой: { message, errors?: { поле: текст } }.
 * 400 - не прошла валидация, 409 - конфликт (например, email уже занят) - в errors по полям.
 */
interface ApiErrorBody {
  message?: string;
  errors?: Record<string, string>;
}

const isHttpError = (error: unknown): error is HttpError =>
  typeof error === "object" && error !== null && "status" in error && "message" in error;

const bodyOf = (error: unknown): ApiErrorBody =>
  isHttpError(error) && typeof error.data === "object" && error.data !== null ? (error.data as ApiErrorBody) : {};

/** Ошибки по полям формы из ответа сервера */
export function getFieldErrors(error: unknown): Record<string, string> {
  return bodyOf(error).errors ?? {};
}

/**
 * Текст ошибки для пользователя: сначала свой текст по HTTP-коду, потом message сервера,
 * для сети и таймаута - понятная подсказка, иначе fallback
 */
export function getErrorMessage(
  error: unknown,
  byStatus: Partial<Record<number, string>> = {},
  fallback = "Что-то пошло не так. Попробуйте ещё раз.",
): string {
  if (!isHttpError(error)) return fallback;
  if (error.status === "NETWORK_ERROR") return "Нет связи с сервером. Проверьте интернет и попробуйте ещё раз.";
  if (error.status === "TIMEOUT") return "Сервер долго не отвечает. Попробуйте ещё раз.";
  return byStatus[error.status] ?? bodyOf(error).message ?? fallback;
}
