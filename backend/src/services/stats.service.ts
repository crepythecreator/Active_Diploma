import { AppDataSource } from "../config/data-source";
import { env } from "../config/env";
import { HttpError } from "../middleware/error";
import { User } from "../models/User";
import { cached, periodKey } from "../utils/cache";
import { createLimiter } from "../utils/limit";
import type { GroupStudentsQuery, StatsPeriod } from "../validators/admin.schema";
import { getProfile, type ProfileDto } from "./profile.service";
import { listMine, type MyRegistrationDto } from "./registrations.service";

/*
 * Статистика администратора. Учитываются опубликованные мероприятия (ACTIVE и COMPLETED), период - по дате
 * начала [from, to). «Записались» - все, кроме отменивших; явка считается только по завершённым мероприятиям
 * (у будущих ещё никто не пришёл): пришли / записались на завершённые.
 */

/** Записи: всего, пришли, не пришли, записались на завершённые (знаменатель явки) */
export interface AttendanceCounts {
  registered: number;
  attended: number;
  missed: number;
  completedRegistered: number;
}

export interface OverviewDto {
  totals: AttendanceCounts & {
    events: number;
    completed: number;
    active: number;
    canceled: number;
    pointsAwarded: number;
    /** Студенты, посетившие хотя бы одно мероприятие за период */
    activeStudents: number;
    /** Все студенты (для охвата) */
    students: number;
  };
  /** По месяцам («2026-10», часовой пояс университета) */
  byMonth: (AttendanceCounts & { month: string; events: number })[];
  byCategory: (AttendanceCounts & { id: string; name: string; events: number })[];
  topEvents: (AttendanceCounts & { id: string; title: string; startsAt: Date; status: string; organizer: string })[];
  topOrganizers: (AttendanceCounts & { id: string; name: string; department: string | null; events: number })[];
}

export interface GroupStatsDto extends AttendanceCounts {
  groupName: string;
  /** Самый частый курс в группе */
  course: number;
  students: number;
  /** Посетили хотя бы одно за период */
  activeStudents: number;
  /** Баллы студентов группы - всего накоплено, не только за период */
  points: number;
}

export interface GroupStudentDto extends AttendanceCounts {
  id: string;
  firstName: string;
  lastName: string;
  avatarUrl: string | null;
  course: number;
  points: number;
  isBlocked: boolean;
}

export interface StudentStatsDto {
  profile: ProfileDto;
  history: MyRegistrationDto[];
}

const PUBLISHED = `('ACTIVE', 'COMPLETED')`;

/** Условие периода по e."startsAt" и параметры к нему; номера параметров - после уже занятых */
function periodWhere(period: StatsPeriod, params: unknown[], alias = "e"): string {
  // Голосования - не мероприятия: в статистике участия их нет
  const parts = [`${alias}.status IN ${PUBLISHED}`, `${alias}.type = 'EVENT'`];
  if (period.from) {
    params.push(period.from);
    parts.push(`${alias}."startsAt" >= $${params.length}`);
  }
  if (period.to) {
    params.push(period.to);
    parts.push(`${alias}."startsAt" < $${params.length}`);
  }
  return parts.join(" AND ");
}

/** Агрегаты по записям: r - event_registrations, e - events */
const COUNTS = `
  count(r.id) FILTER (WHERE r.status <> 'CANCELED')::int AS registered,
  count(r.id) FILTER (WHERE r.status = 'ATTENDED')::int AS attended,
  count(r.id) FILTER (WHERE r.status = 'MISSED')::int AS missed,
  count(r.id) FILTER (WHERE r.status <> 'CANCELED' AND e.status = 'COMPLETED')::int AS "completedRegistered"`;

const query = <T>(sql: string, params: unknown[]) => AppDataSource.query(sql, params) as Promise<T[]>;

/** Агрегаты обзора и групп идут по всем записям периода - не больше двух таких запросов сразу (пул - для пользователей) */
const heavySlot = createLimiter(2);
const heavyQuery = <T>(sql: string, params: unknown[]) => heavySlot(() => query<T>(sql, params));

/** Обзор и группы считаются по всем записям за период: свежие - минуту, потом ещё 10 минут отдаются сразу,
 *  а пересчитываются в фоне (utils/cache) */
const STATS_TTL_MS = 60_000;
const STATS_STALE_MS = 10 * 60_000;

/** Обзор: итоги, по месяцам, по направлениям, лучшие мероприятия и организаторы */
export function overview(period: StatsPeriod): Promise<OverviewDto> {
  return cached(`stats:overview:${periodKey(period)}`, STATS_TTL_MS, () => computeOverview(period), STATS_STALE_MS);
}

async function computeOverview(period: StatsPeriod): Promise<OverviewDto> {
  const params: unknown[] = [];
  const where = periodWhere(period, params);
  const run = <T>(sql: string, extra: unknown[] = []) => heavyQuery<T>(sql, [...params, ...extra]);

  const [[events], [regs], [{ students }], byMonth, byCategory, topEvents, topOrganizers] = await Promise.all([
    run<{ events: number; completed: number; active: number }>(
      `SELECT count(*)::int AS events,
              count(*) FILTER (WHERE e.status = 'COMPLETED')::int AS completed,
              count(*) FILTER (WHERE e.status = 'ACTIVE')::int AS active
       FROM events e WHERE ${where}`,
    ),
    run<AttendanceCounts & { canceled: number; pointsAwarded: number; activeStudents: number }>(
      `SELECT ${COUNTS},
              count(r.id) FILTER (WHERE r.status = 'CANCELED')::int AS canceled,
              coalesce(sum(r."pointsAwarded"), 0)::int AS "pointsAwarded",
              count(DISTINCT r."userId") FILTER (WHERE r.status = 'ATTENDED')::int AS "activeStudents"
       FROM events e JOIN event_registrations r ON r."eventId" = e.id WHERE ${where}`,
    ),
    heavyQuery<{ students: number }>(`SELECT count(*)::int AS students FROM student_profiles`, []),
    run<OverviewDto["byMonth"][number]>(
      `SELECT to_char(e."startsAt" AT TIME ZONE $${params.length + 1}, 'YYYY-MM') AS month,
              count(DISTINCT e.id)::int AS events, ${COUNTS}
       FROM events e LEFT JOIN event_registrations r ON r."eventId" = e.id
       WHERE ${where} GROUP BY 1 ORDER BY 1`,
      [env.APP_TIMEZONE],
    ),
    run<OverviewDto["byCategory"][number]>(
      `SELECT c.id, c.name, count(DISTINCT e.id)::int AS events, ${COUNTS}
       FROM events e JOIN categories c ON c.id = e."categoryId"
       LEFT JOIN event_registrations r ON r."eventId" = e.id
       WHERE ${where} GROUP BY c.id ORDER BY events DESC, attended DESC, c.name`,
    ),
    run<OverviewDto["topEvents"][number]>(
      `SELECT e.id, e.title, e."startsAt", e.status, u."firstName" || ' ' || u."lastName" AS organizer, ${COUNTS}
       FROM events e JOIN users u ON u.id = e."organizerId"
       LEFT JOIN event_registrations r ON r."eventId" = e.id
       WHERE ${where} GROUP BY e.id, u.id ORDER BY attended DESC, registered DESC, e."startsAt" DESC LIMIT 5`,
    ),
    run<OverviewDto["topOrganizers"][number]>(
      `SELECT u.id, u."firstName" || ' ' || u."lastName" AS name, op.department,
              count(DISTINCT e.id)::int AS events, ${COUNTS}
       FROM events e JOIN users u ON u.id = e."organizerId"
       LEFT JOIN organizer_profiles op ON op."userId" = u.id
       LEFT JOIN event_registrations r ON r."eventId" = e.id
       WHERE ${where} GROUP BY u.id, op.id ORDER BY attended DESC, events DESC LIMIT 5`,
    ),
  ]);

  return { totals: { ...events, ...regs, students }, byMonth, byCategory, topEvents, topOrganizers };
}

/** Группы: студенты и баллы (за всё время), записи и явка за период; больше пришедших - выше */
export function groups(period: StatsPeriod): Promise<GroupStatsDto[]> {
  return cached(`stats:groups:${periodKey(period)}`, STATS_TTL_MS, () => computeGroups(period), STATS_STALE_MS);
}

async function computeGroups(period: StatsPeriod): Promise<GroupStatsDto[]> {
  const params: unknown[] = [];
  const where = periodWhere(period, params);
  const [students, regs] = await Promise.all([
    heavyQuery<{ groupName: string; course: number; students: number; points: number }>(
      `SELECT "groupName", mode() WITHIN GROUP (ORDER BY course)::int AS course,
              count(*)::int AS students, coalesce(sum(points), 0)::int AS points
       FROM student_profiles GROUP BY "groupName"`,
      [],
    ),
    heavyQuery<AttendanceCounts & { groupName: string; activeStudents: number }>(
      `SELECT sp."groupName", ${COUNTS},
              count(DISTINCT r."userId") FILTER (WHERE r.status = 'ATTENDED')::int AS "activeStudents"
       FROM event_registrations r
       JOIN student_profiles sp ON sp."userId" = r."userId"
       JOIN events e ON e.id = r."eventId"
       WHERE ${where} GROUP BY sp."groupName"`,
      params,
    ),
  ]);
  const byGroup = new Map(regs.map((r) => [r.groupName, r]));
  const empty = { registered: 0, attended: 0, missed: 0, completedRegistered: 0, activeStudents: 0 };
  return students
    .map((s) => ({ ...s, ...empty, ...byGroup.get(s.groupName), groupName: s.groupName }))
    .sort((a, b) => b.attended - a.attended || b.registered - a.registered || a.groupName.localeCompare(b.groupName, "ru"));
}

/** Студенты группы: записи и явка за период, баллы - всего; больше пришедших - выше */
export async function groupStudents(input: GroupStudentsQuery): Promise<GroupStudentDto[]> {
  const params: unknown[] = [input.group];
  const where = periodWhere(input, params);
  return query<GroupStudentDto>(
    `SELECT u.id, u."firstName", u."lastName", u."avatarUrl", u."isBlocked", sp.course, sp.points,
            count(r.id) FILTER (WHERE r.status <> 'CANCELED' AND e.id IS NOT NULL)::int AS registered,
            count(r.id) FILTER (WHERE r.status = 'ATTENDED' AND e.id IS NOT NULL)::int AS attended,
            count(r.id) FILTER (WHERE r.status = 'MISSED' AND e.id IS NOT NULL)::int AS missed,
            count(r.id) FILTER (WHERE r.status <> 'CANCELED' AND e.status = 'COMPLETED')::int AS "completedRegistered"
     FROM student_profiles sp
     JOIN users u ON u.id = sp."userId"
     LEFT JOIN event_registrations r ON r."userId" = u.id
     LEFT JOIN events e ON e.id = r."eventId" AND ${where}
     WHERE sp."groupName" = $1
     GROUP BY u.id, sp.id
     ORDER BY attended DESC, sp.points DESC, u."lastName", u."firstName"`,
    params,
  );
}

/** Карточка студента: профиль (уровень, баллы, часы) и вся история участия */
export async function student(userId: string): Promise<StudentStatsDto> {
  const user = await AppDataSource.getRepository(User).findOne({ where: { id: userId }, relations: { studentProfile: true } });
  if (!user?.studentProfile) throw new HttpError(404, "Студент не найден");
  const [profile, history] = await Promise.all([getProfile(userId), listMine(userId)]);
  return { profile, history };
}
