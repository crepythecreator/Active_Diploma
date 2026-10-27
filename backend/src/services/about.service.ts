import { AppDataSource } from "../config/data-source";
import { ACTIVIST_LEVELS } from "../config/levels";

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

export async function about(): Promise<AboutDto> {
  const [totals] = (await AppDataSource.query(
    `SELECT
       (SELECT count(*) FROM events WHERE status = 'COMPLETED')::int AS events,
       count(r.id)::int AS attendances,
       count(DISTINCT r."userId")::int AS students,
       coalesce(sum(e.points), 0)::int AS points,
       (SELECT count(*) FROM users WHERE 'ORGANIZER' = ANY(roles) AND NOT "isBlocked")::int AS organizers
     FROM event_registrations r JOIN events e ON e.id = r."eventId"
     WHERE r.status = 'ATTENDED'`,
  )) as AboutDto["totals"][];
  return { totals, levels: ACTIVIST_LEVELS.map(({ name, minPoints, description }) => ({ name, minPoints, description })) };
}
