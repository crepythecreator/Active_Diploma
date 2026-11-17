import { In } from "typeorm";
import { AppDataSource } from "../config/data-source";
import { HttpError } from "../middleware/error";
import { Event } from "../models/Event";
import { EventEditor } from "../models/EventEditor";
import { Role, User } from "../models/User";
import { likePattern, matchingUserIdsSql } from "../utils/search";
import { assertCanManageEvent } from "./eventAccess.service";

export interface OrganizerBriefDto {
  userId: string;
  firstName: string;
  lastName: string;
  email: string;
  department: string | null;
}

const SEARCH_LIMIT = 20;

const toBrief = (user: User): OrganizerBriefDto => ({
  userId: user.id,
  firstName: user.firstName,
  lastName: user.lastName,
  email: user.email,
  department: user.organizerProfile?.department ?? null,
});

/** Незаблокированные пользователи с ролью организатора по имени, логину или email. */
export async function searchOrganizers(q: string): Promise<OrganizerBriefDto[]> {
  const rows = (await AppDataSource.query(
    `SELECT u.id FROM users u
     WHERE $2 = ANY(u.roles) AND NOT u."isBlocked" AND u.id IN (${matchingUserIdsSql("$1", { email: true })})
     ORDER BY u."lastName", u."firstName", u.id LIMIT ${SEARCH_LIMIT}`,
    [likePattern(q), Role.ORGANIZER],
  )) as { id: string }[];
  if (rows.length === 0) return [];
  const users = await AppDataSource.getRepository(User).find({
    where: { id: In(rows.map((row) => row.id)) },
    relations: { organizerProfile: true },
  });
  const byId = new Map(users.map((user) => [user.id, user]));
  return rows.map((row) => byId.get(row.id)).filter((user): user is User => Boolean(user)).map(toBrief);
}

async function ownerEvent(eventId: string, ownerId: string): Promise<Event> {
  const event = await AppDataSource.getRepository(Event).findOne({
    where: { id: eventId },
    relations: { organizer: true },
  });
  if (!event || event.organizer.id !== ownerId) throw new HttpError(404, "Мероприятие не найдено");
  return event;
}

async function listForEvent(eventId: string): Promise<OrganizerBriefDto[]> {
  const rows = await AppDataSource.getRepository(EventEditor).find({
    where: { event: { id: eventId } },
    relations: { user: { organizerProfile: true } },
    order: { user: { lastName: "ASC", firstName: "ASC" } },
  });
  return rows.map((row) => toBrief(row.user));
}

/** Владелец и редакторы могут видеть текущий состав; менять его может только владелец. */
export async function list(eventId: string, userId: string): Promise<OrganizerBriefDto[]> {
  const event = await AppDataSource.getRepository(Event).findOne({ where: { id: eventId }, relations: { organizer: true } });
  await assertCanManageEvent(event, userId);
  return listForEvent(eventId);
}

export async function add(eventId: string, ownerId: string, userId: string): Promise<OrganizerBriefDto[]> {
  const event = await ownerEvent(eventId, ownerId);
  if (userId === ownerId) throw new HttpError(409, "Владелец уже может редактировать мероприятие");
  const user = await AppDataSource.getRepository(User).findOne({
    where: { id: userId },
    relations: { organizerProfile: true },
  });
  // Роли достаточно: профиль с подразделением организатор может заполнить позже в настройках.
  // Поиск использует то же правило, поэтому найденного кандидата всегда можно добавить.
  if (!user || !user.roles.includes(Role.ORGANIZER)) {
    throw new HttpError(404, "Организатор не найден");
  }
  if (user.isBlocked) throw new HttpError(409, "Организатор заблокирован");

  await AppDataSource.createQueryBuilder()
    .insert()
    .into(EventEditor)
    .values({ event: { id: event.id }, user: { id: user.id } })
    .orIgnore()
    .execute();
  return listForEvent(eventId);
}

export async function remove(eventId: string, ownerId: string, userId: string): Promise<OrganizerBriefDto[]> {
  await ownerEvent(eventId, ownerId);
  await AppDataSource.getRepository(EventEditor).delete({ event: { id: eventId }, user: { id: userId } });
  return listForEvent(eventId);
}
