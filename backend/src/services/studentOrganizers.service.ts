import { In } from "typeorm";
import { AppDataSource } from "../config/data-source";
import { HttpError } from "../middleware/error";
import { Event } from "../models/Event";
import { EventStudentOrganizer } from "../models/EventStudentOrganizer";
import { Role, User } from "../models/User";
import { likePattern, matchingUserIdsSql } from "../utils/search";
import { assertCanManageEvent } from "./eventAccess.service";

/** Студент в поиске и в команде организаторов (StudentBrief на фронте) */
export interface StudentBriefDto {
  userId: string;
  firstName: string;
  lastName: string;
  course: number | null;
  groupName: string | null;
}

const SEARCH_LIMIT = 20;

const toBrief = (u: User): StudentBriefDto => ({
  userId: u.id,
  firstName: u.firstName,
  lastName: u.lastName,
  course: u.studentProfile?.course ?? null,
  groupName: u.studentProfile?.groupName ?? null,
});

/** Своё мероприятие организатора (любой статус); чужое и несуществующее - «не найдено» */
async function ownEvent(eventId: string, organizerId: string): Promise<Event> {
  const event = await AppDataSource.getRepository(Event).findOne({ where: { id: eventId }, relations: { organizer: true } });
  await assertCanManageEvent(event, organizerId);
  if (!event) throw new HttpError(404, "Мероприятие не найдено");
  return event;
}

/** Студенты по имени и фамилии (в любом порядке), логину или группе - для добавления в команду; без заблокированных */
export async function searchStudents(q: string): Promise<StudentBriefDto[]> {
  const rows = (await AppDataSource.query(
    `SELECT u.id FROM users u
     WHERE $2 = ANY(u.roles) AND NOT u."isBlocked" AND u.id IN (${matchingUserIdsSql("$1", { email: false })})
     ORDER BY u."lastName", u."firstName", u.id LIMIT ${SEARCH_LIMIT}`,
    [likePattern(q), Role.STUDENT],
  )) as { id: string }[];
  if (rows.length === 0) return [];
  const users = await AppDataSource.getRepository(User).find({
    where: { id: In(rows.map((r) => r.id)) },
    relations: { studentProfile: true },
  });
  const byId = new Map(users.map((u) => [u.id, u]));
  return rows
    .map((r) => byId.get(r.id))
    .filter((u): u is User => u?.studentProfile != null)
    .map(toBrief);
}

/** Команда мероприятия по фамилии */
export async function listForEvent(eventId: string): Promise<StudentBriefDto[]> {
  const rows = await AppDataSource.getRepository(EventStudentOrganizer).find({
    where: { event: { id: eventId } },
    relations: { user: { studentProfile: true } },
    order: { user: { lastName: "ASC", firstName: "ASC" } },
  });
  return rows.map((r) => toBrief(r.user));
}

/** GET /events/:id/student-organizers - организатор, своё */
export async function list(eventId: string, organizerId: string): Promise<StudentBriefDto[]> {
  await ownEvent(eventId, organizerId);
  return listForEvent(eventId);
}

/** Добавить студента в команду; уже в команде - ничего не меняется. В ответе - команда целиком */
export async function add(eventId: string, organizerId: string, userId: string): Promise<StudentBriefDto[]> {
  const event = await ownEvent(eventId, organizerId);
  const user = await AppDataSource.getRepository(User).findOne({ where: { id: userId }, relations: { studentProfile: true } });
  if (!user || !user.roles.includes(Role.STUDENT) || !user.studentProfile) throw new HttpError(404, "Студент не найден");
  if (user.isBlocked) throw new HttpError(409, "Студент заблокирован");

  await AppDataSource.createQueryBuilder()
    .insert()
    .into(EventStudentOrganizer)
    .values({ event: { id: event.id }, user: { id: user.id } })
    .orIgnore()
    .execute();
  return listForEvent(eventId);
}

/** Убрать студента из команды; не в команде - ничего не меняется */
export async function remove(eventId: string, organizerId: string, userId: string): Promise<StudentBriefDto[]> {
  await ownEvent(eventId, organizerId);
  await AppDataSource.getRepository(EventStudentOrganizer).delete({ event: { id: eventId }, user: { id: userId } });
  return listForEvent(eventId);
}
