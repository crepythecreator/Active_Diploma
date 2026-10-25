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

/** Проверяет тело запроса схемой zod; дальше в req.body — уже очищенные данные (trim, lowercase и т. п.) */
export const validate =
  (schema: ZodType): RequestHandler =>
  (req, _res, next) => {
    const result = schema.safeParse(req.body ?? {});
    if (!result.success) throw new HttpError(400, "Проверьте данные формы", toFieldErrors(result.error));
    req.body = result.data;
    next();
  };
