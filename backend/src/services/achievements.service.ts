import { AppDataSource } from "../config/data-source";
import { ACHIEVEMENTS, type AchievementIcon, type AttendedEvent } from "../config/achievements";
import { env } from "../config/env";

/** Достижение в ответе API (Achievement на фронте) */
export interface AchievementDto {
  id: string;
  /** Скрытое и не полученное - «Секретное достижение» */
  title: string;
  description: string;
  /** "secret" - у скрытого, пока не получено */
  icon: AchievementIcon | "secret";
  hidden: boolean;
  unlocked: boolean;
  unlockedAt: Date | null;
  /** Набрано из target (у скрытого не полученного - 0, чтобы не подсказывать условие) */
  progress: number;
  target: number;
}

export interface AchievementsDto {
  items: AchievementDto[];
  unlocked: number;
  total: number;
}

/** Посещённые мероприятия студента по дате начала - всё, что нужно условиям достижений */
async function attendedEvents(userId: string): Promise<AttendedEvent[]> {
  const rows = (await AppDataSource.query(
    `SELECT e."startsAt", e."endsAt", r."createdAt" AS "registeredAt", c.name AS category, r."pointsAwarded" AS points
     FROM event_registrations r
     JOIN events e ON e.id = r."eventId"
     JOIN categories c ON c.id = e."categoryId"
     WHERE r."userId" = $1 AND r.status = 'ATTENDED' AND e."startsAt" IS NOT NULL AND e."endsAt" IS NOT NULL
     ORDER BY e."startsAt", e.id`,
    [userId],
  )) as { startsAt: Date; endsAt: Date; registeredAt: Date; category: string; points: number }[];
  return rows;
}

/**
 * Достижения студента: полученные - с датой, остальные - с прогрессом. Скрытые не полученные отдаются
 * без названия, условия и прогресса. Порядок - как в config/achievements.ts.
 */
export async function listForStudent(userId: string): Promise<AchievementsDto> {
  const ctx = { attended: await attendedEvents(userId), timeZone: env.APP_TIMEZONE };
  const items = ACHIEVEMENTS.map((a): AchievementDto => {
    const { value, unlockedAt } = a.evaluate(ctx);
    const unlocked = unlockedAt !== null;
    const secret = Boolean(a.hidden) && !unlocked;
    return {
      id: a.id,
      title: secret ? "Секретное достижение" : a.title,
      description: secret ? "Условие откроется вместе с наградой" : a.description,
      icon: secret ? "secret" : a.icon,
      hidden: Boolean(a.hidden),
      unlocked,
      unlockedAt,
      progress: secret ? 0 : Math.min(value, a.target),
      target: secret ? 1 : a.target,
    };
  });
  return { items, unlocked: items.filter((a) => a.unlocked).length, total: items.length };
}
