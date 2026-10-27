import type { ErrorRequestHandler, RequestHandler } from "express";

/**
 * Ошибка с HTTP-статусом. Ответ: { message, errors?: { поле: текст } } -
 * фронт показывает errors под полями формы (getFieldErrors), message - общим текстом.
 */
export class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly errors?: Record<string, string>,
  ) {
    super(message);
  }
}

/** Неизвестный адрес внутри /api */
export const notFound: RequestHandler = (_req, res) => {
  res.status(404).json({ message: "Не найдено" });
};

/** Последний обработчик: известные ошибки - их статус, остальное - 500 без подробностей наружу */
export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof HttpError) {
    res.status(err.status).json({ message: err.message, ...(err.errors && { errors: err.errors }) });
    return;
  }
  // Ошибки express.json(): битый JSON, слишком большое тело
  if (err?.type === "entity.parse.failed") {
    res.status(400).json({ message: "Некорректный JSON в запросе" });
    return;
  }
  if (err?.type === "entity.too.large") {
    res.status(413).json({ message: "Слишком большой запрос" });
    return;
  }
  console.error(err);
  res.status(500).json({ message: "Внутренняя ошибка сервера" });
};
