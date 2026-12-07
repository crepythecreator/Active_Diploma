import { In } from "typeorm";
import { AppDataSource } from "../config/data-source";
import { HttpError } from "../middleware/error";
import { Notification, NotificationType } from "../models/Notification";
import { EventEditor } from "../models/EventEditor";
import { Category } from "../models/Category";
import { CategoryOrganizer } from "../models/CategoryOrganizer";
import { OrganizerProfile } from "../models/OrganizerProfile";
import { Role, User } from "../models/User";
import { likePattern, matchingUserIdsSql } from "../utils/search";
import type { AdminUsersQuery, UpdateUserInput } from "../validators/admin.schema";

/** Пользователь в списке админа (AdminUser на фронте) */
export interface AdminUserDto {
  id: string;
  email: string;
  login: string;
  firstName: string;
  lastName: string;
  roles: Role[];
  isBlocked: boolean;
  avatarUrl: string | null;
  createdAt: Date;
  studentProfile: { course: number; groupName: string; points: number } | null;
  organizerProfile: { department: string } | null;
}

export interface AdminUsersPage {
  items: AdminUserDto[];
  total: number;
  page: number;
  pageSize: number;
}

const PAGE_SIZE = 30;

const ROLE_LABEL: Record<Role, string> = {
  [Role.STUDENT]: "студент",
  [Role.ORGANIZER]: "организатор",
  [Role.ADMIN]: "администратор",
};

const toDto = (u: User): AdminUserDto => ({
  id: u.id,
  email: u.email,
  login: u.login,
  firstName: u.firstName,
  lastName: u.lastName,
  roles: u.roles,
  isBlocked: u.isBlocked,
  avatarUrl: u.avatarUrl,
  createdAt: u.createdAt,
  studentProfile: u.studentProfile
    ? { course: u.studentProfile.course, groupName: u.studentProfile.groupName, points: u.studentProfile.points }
    : null,
  organizerProfile: u.organizerProfile ? { department: u.organizerProfile.department } : null,
});

const withProfiles = { studentProfile: true, organizerProfile: true } as const;

/**
 * Пользователи по фамилии: поиск по имени и фамилии (в любом порядке), логину, почте и группе; фильтр по роли.
 * Страница id - по индексу IDX_users_name_order, счётчик - отдельно (параллельно), профили - третьим запросом по id.
 */
export async function listUsers(query: AdminUsersQuery): Promise<AdminUsersPage> {
  const params: unknown[] = [];
  const conditions: string[] = [];
  if (query.q) {
    params.push(likePattern(query.q));
    conditions.push(`u.id IN (${matchingUserIdsSql(`$${params.length}`, { email: true })})`);
  }
  if (query.role) {
    params.push(query.role);
    conditions.push(`$${params.length} = ANY(u.roles)`);
  }
  const where = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

  const [page, [{ total }]] = await Promise.all([
    AppDataSource.query(
      `SELECT u.id FROM users u ${where}
       ORDER BY u."lastName", u."firstName", u.id LIMIT ${PAGE_SIZE} OFFSET $${params.length + 1}`,
      [...params, (query.page - 1) * PAGE_SIZE],
    ) as Promise<{ id: string }[]>,
    AppDataSource.query(`SELECT count(*)::int AS total FROM users u ${where}`, params) as Promise<{ total: number }[]>,
  ]);

  const ids = page.map((r) => r.id);
  const users = ids.length > 0 ? await AppDataSource.getRepository(User).find({ where: { id: In(ids) }, relations: withProfiles }) : [];
  const byId = new Map(users.map((u) => [u.id, u]));
  const items = ids.map((id) => byId.get(id)).filter((u) => u !== undefined).map(toDto);
  return { items, total, page: query.page, pageSize: PAGE_SIZE };
}

/** «Выданы права: организатор. Сняты права: администратор.» */
function rolesChangeText(before: Role[], after: Role[]): string | null {
  const added = after.filter((r) => !before.includes(r)).map((r) => ROLE_LABEL[r]);
  const removed = before.filter((r) => !after.includes(r)).map((r) => ROLE_LABEL[r]);
  const parts = [added.length && `Выданы права: ${added.join(", ")}.`, removed.length && `Сняты права: ${removed.join(", ")}.`];
  const text = parts.filter(Boolean).join(" ");
  return text || null;
}

/**
 * Роли, блокировка и подразделение пользователя. Себе нельзя снять права администратора и заблокировать себя -
 * иначе можно остаться без администратора. Роль студента выдаётся только тому, у кого есть профиль студента
 * (курс и группа - из регистрации). Организатору без подразделения его можно указать здесь, иначе он заполнит
 * его сам в настройках. Изменение ролей приходит пользователю уведомлением.
 */
export async function updateUser(adminId: string, userId: string, input: UpdateUserInput): Promise<AdminUserDto> {
  await AppDataSource.transaction(async (manager) => {
    const user = await manager.createQueryBuilder(User, "u")
      .leftJoinAndSelect("u.studentProfile", "studentProfile")
      .leftJoinAndSelect("u.organizerProfile", "organizerProfile")
      .where("u.id = :userId", { userId })
      .setLock("pessimistic_write", undefined, ["u"])
      .getOne();
    if (!user) throw new HttpError(404, "Пользователь не найден");

    if (userId === adminId) {
      if (input.roles && !input.roles.includes(Role.ADMIN)) {
        throw new HttpError(409, "Нельзя снять права администратора с себя - попросите другого администратора");
      }
      if (input.isBlocked) throw new HttpError(409, "Нельзя заблокировать себя");
    }

    const before = user.roles;
    if (input.roles) {
      if (input.roles.includes(Role.STUDENT) && !before.includes(Role.STUDENT) && !user.studentProfile) {
        throw new HttpError(409, "У пользователя нет профиля студента (курс и группа) - роль студента выдать нельзя", {
          roles: "Нет профиля студента",
        });
      }
      user.roles = input.roles;
      // Снятие роли организатора одновременно отзывает выданный доступ к чужим мероприятиям.
      if (before.includes(Role.ORGANIZER) && !input.roles.includes(Role.ORGANIZER)) {
        await manager.delete(EventEditor, { user: { id: user.id } });
        await manager.delete(CategoryOrganizer, { userId: user.id });
        user.organizerRestricted = false;
        await manager.update(Category, { responsible: { id: user.id } }, { responsible: null });
      }
    }
    if (input.isBlocked !== undefined) {
      user.isBlocked = input.isBlocked;
      if (input.isBlocked) {
        await manager.update(Category, { responsible: { id: user.id } }, { responsible: null });
        await manager.query('DELETE FROM auth_sessions WHERE "userId" = $1', [user.id]);
      }
    }
    await manager.save(user);

    if (input.department !== undefined) {
      if (!user.roles.includes(Role.ORGANIZER)) {
        throw new HttpError(400, "Проверьте данные формы", { department: "Подразделение - только у организатора" });
      }
      const profile = user.organizerProfile ?? manager.create(OrganizerProfile, { user });
      profile.department = input.department;
      await manager.save(OrganizerProfile, profile);
    }

    const change = rolesChangeText(before, user.roles);
    if (change) {
      await manager.save(
        manager.create(Notification, {
          type: NotificationType.ROLE_CHANGED,
          title: "Права изменены",
          body: change,
          user: { id: user.id } as User,
        }),
      );
    }
  });

  const user = await AppDataSource.getRepository(User).findOneOrFail({ where: { id: userId }, relations: withProfiles });
  return toDto(user);
}
