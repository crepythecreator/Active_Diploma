import type { RequestHandler } from "express";
import type { ZodError, ZodType } from "zod";
import { HttpError } from "./error";

/** Ошибки zod → { "поле": "текст" }; вложенные — через точку: «studentProfile.course» */
function toFieldErrors(error: ZodError): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) {
    const field = issue.path.join(".") || "_";
    errors[field] ??= issue.message;
  }
  return errors;
}

/**
 * Разбор данных схемой zod с ошибкой 400 в общем формате. Для query-параметров: в Express 5 req.query
 * только для чтения, поэтому контроллер разбирает его сам — parseOrThrow(schema, req.query)
 */
export function parseOrThrow<T extends ZodType>(schema: T, data: unknown): ReturnType<T["parse"]> {
  const result = schema.safeParse(data);
  if (!result.success) throw new HttpError(400, "Проверьте параметры запроса", toFieldErrors(result.error));
  return result.data as ReturnType<T["parse"]>;
}

/** Проверяет тело запроса схемой zod; дальше в req.body — уже очищенные данные (trim, lowercase и т. п.) */
export const validate =
  (schema: ZodType): RequestHandler =>
  (req, _res, next) => {
    const result = schema.safeParse(req.body ?? {});
    if (!result.success) throw new HttpError(400, "Проверьте данные формы", toFieldErrors(result.error));
    req.body = result.data;
    next();
  };
