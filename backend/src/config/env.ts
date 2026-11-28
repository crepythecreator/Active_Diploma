import "dotenv/config";
import { z } from "zod";

// Переменные окружения проверяются при старте: без нужных сервер не запустится (образец - .env.example)
const schema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: z.coerce.number().int().positive().default(4000),
  DATABASE_URL: z.string().min(1),
  JWT_SECRET: z.string().min(1),
  // Срок сессии: «7d», «12h», «30m» или число секунд
  JWT_EXPIRES_IN: z.string().regex(/^\d+[smhd]?$/, "Формат: 7d, 12h, 30m или секунды").default("7d"),
  // Cookie только по HTTPS; по умолчанию - в production. Если прод пока без HTTPS - COOKIE_SECURE=false
  // Пустая строка (так передаёт docker-compose незаданную переменную) - как «не задано»
  COOKIE_SECURE: z.enum(["true", "false", ""]).optional(),
  CORS_ORIGIN: z.string().default("http://localhost:3000"),
  UPLOAD_DIR: z.string().default("uploads"),
  ALLOW_EVENT_PUBLICATION_WITHOUT_REVIEW: z.enum(["true", "false"]).default("false").transform((value) => value === "true"),
  // Часовой пояс университета: по нему статистика делит мероприятия по месяцам (сервер в Docker - в UTC)
  APP_TIMEZONE: z.string().default("Europe/Moscow"),
  // БД (config/database.ts): размер пула, предел на запрос и порог «медленного» запроса для лога, мс
  DB_POOL_MAX: z.coerce.number().int().positive().default(10),
  DB_STATEMENT_TIMEOUT_MS: z.coerce.number().int().positive().default(10_000),
  DB_SLOW_QUERY_MS: z.coerce.number().int().positive().default(200),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  console.error("Ошибка в переменных окружения:", z.flattenError(parsed.error).fieldErrors);
  process.exit(1);
}

export const isProduction = parsed.data.NODE_ENV === "production";

if (isProduction && (parsed.data.JWT_SECRET === "change-me" || parsed.data.JWT_SECRET.length < 32)) {
  console.error("JWT_SECRET в production должен быть случайной строкой от 32 символов (openssl rand -hex 32)");
  process.exit(1);
}

export const env = {
  ...parsed.data,
  COOKIE_SECURE: parsed.data.COOKIE_SECURE ? parsed.data.COOKIE_SECURE === "true" : isProduction,
};
