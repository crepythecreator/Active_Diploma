import { QueryFailedError, type EntityManager } from "typeorm";
import { randomUUID } from "node:crypto";
import { AppDataSource } from "../config/data-source";
import { HttpError } from "../middleware/error";
import { StudentProfile } from "../models/StudentProfile";
import { Role, User } from "../models/User";
import { hashPassword, verifyPassword } from "../utils/password";
import type { LoginInput, RegisterInput } from "../validators/auth.schema";
import { SESSION_TTL_SECONDS, signSession } from "../utils/jwt";

const users = () => AppDataSource.getRepository(User);

/** Текущий пользователь в ответах /auth/* (SessionUser на фронте) */
export interface SessionUserDto {
  id: string;
  email: string;
  login: string;
  firstName: string;
  lastName: string;
  roles: Role[];
  /** Фото профиля; null - инициалы */
  avatarUrl: string | null;
}

export const toSessionUser = (user: User): SessionUserDto => ({
  id: user.id,
  email: user.email,
  login: user.login,
  firstName: user.firstName,
  lastName: user.lastName,
  roles: user.roles,
  avatarUrl: user.avatarUrl,
});

const registrationConflict = () => new HttpError(409, "Не удалось зарегистрироваться с этими данными");

/** Логин сравниваем без учёта регистра. */
const findByLogin = (login: string) =>
  users().createQueryBuilder("u").where("LOWER(u.login) = LOWER(:login)", { login });

/** Аккаунт, профиль и сессия создаются атомарно. */
export async function register(input: RegisterInput): Promise<{ user: SessionUserDto; token: string }> {
  const passwordHash = await hashPassword(input.password);
  try {
    return await AppDataSource.transaction(async (manager) => {
      const user = await manager.save(
        manager.create(User, {
          email: input.email,
          login: input.login,
          passwordHash,
          firstName: input.firstName,
          lastName: input.lastName,
          roles: [Role.STUDENT],
          personalDataConsentAt: new Date(),
        }),
      );
      await manager.save(manager.create(StudentProfile, { course: input.course, groupName: input.groupName, user }));
      return { user: toSessionUser(user), token: await insertSession(manager, user.id) };
    });
  } catch (error) {
    if (error instanceof QueryFailedError && (error.driverError as { code?: string }).code === "23505") {
      throw registrationConflict();
    }
    throw error;
  }
}

/** Вход по email (если есть «@») или логину. Неверные данные - одна и та же ошибка, без подсказки, что именно не так */
export async function login({ identifier, password }: LoginInput): Promise<{ user: SessionUserDto; token: string }> {
  const query = identifier.includes("@")
    ? users().createQueryBuilder("u").where("u.email = :email", { email: identifier.toLowerCase() })
    : findByLogin(identifier);
  const user = await query.addSelect("u.passwordHash").getOne();

  if (!(await verifyPassword(password, user?.passwordHash)) || !user) {
    throw new HttpError(401, "Неверный логин или пароль");
  }
  if (user.isBlocked) throw new HttpError(403, "Аккаунт заблокирован");
  return AppDataSource.transaction(async (manager) => {
    const current = await manager.createQueryBuilder(User, "u").addSelect("u.passwordHash")
      .where("u.id = :id", { id: user.id }).setLock("pessimistic_read").getOne();
    if (!current || current.isBlocked || current.passwordHash !== user.passwordHash) {
      throw new HttpError(401, "Нужно войти");
    }
    return { user: toSessionUser(current), token: await insertSession(manager, current.id) };
  });
}

export async function insertSession(manager: EntityManager, userId: string): Promise<string> {
  const sessionId = randomUUID();
  await manager.query('INSERT INTO auth_sessions (id, "userId", "expiresAt") VALUES ($1, $2, $3)', [
    sessionId, userId, new Date(Date.now() + SESSION_TTL_SECONDS * 1000),
  ]);
  return signSession(userId, sessionId);
}

export async function revokeSession(sessionId: string, userId: string): Promise<void> {
  await AppDataSource.query('DELETE FROM auth_sessions WHERE id = $1 AND "userId" = $2', [sessionId, userId]);
}

/** Для middleware: роли и блокировка - из БД, поэтому выдача прав и блокировка действуют сразу */
export async function findActiveUser(id: string, sessionId: string): Promise<Pick<User, "id" | "roles"> | null> {
  const rows: Pick<User, "id" | "roles">[] = await AppDataSource.query(
    `SELECT u.id, u.roles::text[] AS roles FROM users u
     JOIN auth_sessions s ON s."userId" = u.id
     WHERE u.id = $1 AND s.id = $2 AND s."expiresAt" > now() AND NOT u."isBlocked"`,
    [id, sessionId],
  );
  return rows[0] ?? null;
}

export async function getSessionUser(id: string): Promise<SessionUserDto> {
  const user = await users().findOneBy({ id });
  if (!user) throw new HttpError(401, "Нужно войти");
  return toSessionUser(user);
}
