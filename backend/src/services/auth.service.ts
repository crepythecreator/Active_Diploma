import { QueryFailedError } from "typeorm";
import { AppDataSource } from "../config/data-source";
import { HttpError } from "../middleware/error";
import { StudentProfile } from "../models/StudentProfile";
import { Role, User } from "../models/User";
import { hashPassword, verifyPassword } from "../utils/password";
import type { LoginInput, RegisterInput } from "../validators/auth.schema";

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

const EMAIL_TAKEN = "Этот email уже зарегистрирован";
const LOGIN_TAKEN = "Этот логин уже занят";

/** Логин сравниваем без учёта регистра: «Anya» и «anya» - один логин */
const findByLogin = (login: string) =>
  users().createQueryBuilder("u").where("LOWER(u.login) = LOWER(:login)", { login });

/** Нарушение уникальности в PostgreSQL (гонка двух регистраций с одним email/логином) */
function takenFieldOf(error: unknown): "email" | "login" | null {
  if (!(error instanceof QueryFailedError)) return null;
  const driver = error.driverError as { code?: string; detail?: string };
  if (driver.code !== "23505") return null;
  // Логин уникален без учёта регистра - индекс по выражению: «Key (lower(login::text))=(anya) already exists»
  return driver.detail?.includes("(email)") ? "email" : /\blogin\b/.test(driver.detail ?? "") ? "login" : null;
}

/** Регистрация студента: пользователь с ролью STUDENT и профиль студента - в одной транзакции */
export async function register(input: RegisterInput): Promise<SessionUserDto> {
  const errors: Record<string, string> = {};
  if (await users().exists({ where: { email: input.email } })) errors.email = EMAIL_TAKEN;
  if (await findByLogin(input.login).getExists()) errors.login = LOGIN_TAKEN;
  if (Object.keys(errors).length > 0) throw new HttpError(409, "Email или логин уже заняты", errors);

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
      return toSessionUser(user);
    });
  } catch (error) {
    const field = takenFieldOf(error);
    if (field) throw new HttpError(409, "Email или логин уже заняты", { [field]: field === "email" ? EMAIL_TAKEN : LOGIN_TAKEN });
    throw error;
  }
}

/** Вход по email (если есть «@») или логину. Неверные данные - одна и та же ошибка, без подсказки, что именно не так */
export async function login({ identifier, password }: LoginInput): Promise<SessionUserDto> {
  const query = identifier.includes("@")
    ? users().createQueryBuilder("u").where("u.email = :email", { email: identifier.toLowerCase() })
    : findByLogin(identifier);
  const user = await query.addSelect("u.passwordHash").getOne();

  if (!(await verifyPassword(password, user?.passwordHash)) || !user) {
    throw new HttpError(401, "Неверный логин или пароль");
  }
  if (user.isBlocked) throw new HttpError(403, "Аккаунт заблокирован");
  return toSessionUser(user);
}

/** Для middleware: роли и блокировка - из БД, поэтому выдача прав и блокировка действуют сразу */
export async function findActiveUser(id: string): Promise<Pick<User, "id" | "roles"> | null> {
  const user = await users().findOne({ where: { id }, select: { id: true, roles: true, isBlocked: true } });
  return user && !user.isBlocked ? user : null;
}

export async function getSessionUser(id: string): Promise<SessionUserDto> {
  const user = await users().findOneBy({ id });
  if (!user) throw new HttpError(401, "Нужно войти");
  return toSessionUser(user);
}
