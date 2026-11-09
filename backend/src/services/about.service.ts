import { AppDataSource } from "../config/data-source";
import { ACTIVIST_LEVELS } from "../config/levels";
import { cached } from "../utils/cache";

/** Страница «О сервисе»: живые итоги за всё время и уровни активиста (те же, что в профиле) */
export interface AboutDto {
  totals: {
    /** Проведённые (COMPLETED) мероприятия */
    events: number;
    /** Посещения (ATTENDED) */
    attendances: number;
    /** Студенты, побывавшие хотя бы на одном */
    students: number;
    /** Начислено баллов за посещения */
    points: number;
    organizers: number;
  };
  levels: { name: string; minPoints: number; description: string }[];
}

/** Итоги за всё время открывает каждый пользователь, а считаются они по всем посещениям: свежие - 5 минут,
 *  потом ещё час отдаются сразу, а пересчитываются в фоне */
const ABOUT_TTL_MS = 5 * 60_000;
const ABOUT_STALE_MS = 60 * 60_000;

export function about(): Promise<AboutDto> {
  return cached("about", ABOUT_TTL_MS, computeAbout, ABOUT_STALE_MS);
}

async function computeAbout(): Promise<AboutDto> {
  const [totals] = (await AppDataSource.query(
    `SELECT
       (SELECT count(*) FROM events WHERE status = 'COMPLETED' AND type = 'EVENT')::int AS events,
       count(r.id)::int AS attendances,
       count(DISTINCT r."userId")::int AS students,
       coalesce(sum(r."pointsAwarded"), 0)::int AS points,
       (SELECT count(*) FROM users WHERE 'ORGANIZER' = ANY(roles) AND NOT "isBlocked")::int AS organizers
     FROM event_registrations r
     WHERE r.status = 'ATTENDED'`,
  )) as AboutDto["totals"][];
  return { totals, levels: ACTIVIST_LEVELS.map(({ name, minPoints, description }) => ({ name, minPoints, description })) };
}
