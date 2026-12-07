import { unlink } from "node:fs/promises";
import path from "node:path";
import { AppDataSource } from "../config/data-source";
import { ACTIVIST_LEVELS, levelOf, type ActivistLevel } from "../config/levels";
import { resolveNotificationSettings, type NotificationTopic } from "../config/notificationTopics";
import { EventRegistration, RegistrationStatus } from "../models/EventRegistration";
import { HttpError, logInternalError } from "../middleware/error";
import { AVATARS_DIR, UPLOAD_IMAGE_NAME } from "./uploadStorage.service";
import { OrganizerProfile } from "../models/OrganizerProfile";
import { StudentProfile } from "../models/StudentProfile";
import { Role, User, type AvatarCrop } from "../models/User";
import { participationHours } from "../utils/participation";
import { hashPassword, verifyPassword } from "../utils/password";
import { avatarCropSchema, type ChangePasswordInput, type UpdateProfileInput } from "../validators/profile.schema";
import { insertSession } from "./auth.service";

/** Свой профиль (Profile на фронте): общие поля + профиль студента и/или организатора */
export interface ProfileDto {
  id: string;
  email: string;
  login: string;
  firstName: string;
  lastName: string;
  roles: Role[];
  /** Фото профиля; null - инициалы */
  avatarUrl: string | null;
  /** Исходник фото и кадр на нём - для «Изменить»; у старых фото исходника может не быть */
  avatarOriginalUrl: string | null;
  avatarCrop: AvatarCrop | null;
  studentProfile: StudentProfileDto | null;
  organizerProfile: { department: string } | null;
  /** Включены ли разделы уведомлений; отключённые не приходят */
  notificationSettings: Record<NotificationTopic, boolean>;
}

/** number - порядковый номер уровня с 1 («Активист · уровень 3») */
type LevelDto = Pick<ActivistLevel, "name" | "minPoints"> & { number: number };

export interface StudentProfileDto {
  course: number;
  groupName: string;
  points: number;
  /** Посещённые мероприятия (ATTENDED) */
  eventsCount: number;
  /** Часы участия по посещённым мероприятиям, с точностью до 0,1 */
  helpHours: number;
  level: LevelDto;
  /** null - максимальный уровень */
  nextLevel: LevelDto | null;
}

/** Сколько мероприятий посещено и сколько часов это заняло */
async function attendanceStats(userId: string): Promise<{ eventsCount: number; helpHours: number }> {
  const attended = await AppDataSource.getRepository(EventRegistration).find({
    where: { user: { id: userId }, status: RegistrationStatus.ATTENDED },
    relations: { event: true },
    select: { id: true, event: { id: true, startsAt: true, endsAt: true } },
  });
  // Записаться можно только на опубликованное - у него даты есть всегда; проверка - для типов
  const hours = attended.reduce(
    (sum, r) => sum + (r.event.startsAt && r.event.endsAt ? participationHours(r.event.startsAt, r.event.endsAt) : 0),
    0,
  );
  return { eventsCount: attended.length, helpHours: Math.round(hours * 10) / 10 };
}

const pickLevel = (level: ActivistLevel): LevelDto => ({
  name: level.name,
  minPoints: level.minPoints,
  number: ACTIVIST_LEVELS.indexOf(level) + 1,
});

async function toStudentProfile(userId: string, profile: StudentProfile): Promise<StudentProfileDto> {
  const { level, nextLevel } = levelOf(profile.points);
  return {
    course: profile.course,
    groupName: profile.groupName,
    points: profile.points,
    ...(await attendanceStats(userId)),
    level: pickLevel(level),
    nextLevel: nextLevel && pickLevel(nextLevel),
  };
}

const toProfile = async (user: User): Promise<ProfileDto> => ({
  id: user.id,
  email: user.email,
  login: user.login,
  firstName: user.firstName,
  lastName: user.lastName,
  roles: user.roles,
  avatarUrl: user.avatarUrl,
  avatarOriginalUrl: user.avatarOriginalUrl ? "/api/profile/avatar/original" : null,
  avatarCrop: user.avatarCrop,
  studentProfile: user.studentProfile ? await toStudentProfile(user.id, user.studentProfile) : null,
  organizerProfile: user.organizerProfile ? { department: user.organizerProfile.department } : null,
  notificationSettings: resolveNotificationSettings(user.notificationSettings),
});

const withProfiles = { studentProfile: true, organizerProfile: true } as const;

export async function getProfile(userId: string): Promise<ProfileDto> {
  const user = await AppDataSource.getRepository(User).findOne({ where: { id: userId }, relations: withProfiles });
  if (!user) throw new HttpError(401, "Нужно войти");
  return toProfile(user);
}

/**
 * Имя, фамилия, настройки уведомлений; курс и группа - только студенту; подразделение - только организатору.
 * Email, логин и баллы здесь не меняются (баллы - только отметкой посещения).
 */
export async function updateProfile(userId: string, input: UpdateProfileInput): Promise<ProfileDto> {
  await AppDataSource.transaction(async (manager) => {
    const user = await manager.findOne(User, { where: { id: userId }, relations: withProfiles });
    if (!user) throw new HttpError(401, "Нужно войти");

    if (input.firstName !== undefined) user.firstName = input.firstName;
    if (input.lastName !== undefined) user.lastName = input.lastName;
    if (input.notificationSettings) user.notificationSettings = { ...user.notificationSettings, ...input.notificationSettings };
    await manager.save(user);

    if (input.studentProfile) {
      if (!user.roles.includes(Role.STUDENT)) throw new HttpError(403, "У вас нет профиля студента");
      const profile = user.studentProfile;
      if (!profile) throw new HttpError(409, "Профиль студента не найден - обратитесь к администратору");
      Object.assign(profile, input.studentProfile);
      await manager.save(StudentProfile, profile);
    }

    if (input.organizerProfile) {
      if (!user.roles.includes(Role.ORGANIZER)) throw new HttpError(403, "У вас нет профиля организатора");
      // Роль могли выдать без подразделения - тогда профиль создаётся при первом заполнении
      const profile = user.organizerProfile ?? manager.create(OrganizerProfile, { user });
      if (input.organizerProfile.department !== undefined) profile.department = input.organizerProfile.department;
      if (!profile.department) throw new HttpError(400, "Проверьте данные формы", { "organizerProfile.department": "Укажите подразделение" });
      await manager.save(OrganizerProfile, profile);
    }
  });
  return getProfile(userId);
}

/** Смена пароля: нужен текущий пароль */
export async function changePassword(userId: string, sessionId: string, input: ChangePasswordInput): Promise<string> {
  const users = AppDataSource.getRepository(User);
  const user = await users.createQueryBuilder("u").addSelect("u.passwordHash").where("u.id = :userId", { userId }).getOne();
  if (!user || user.isBlocked) throw new HttpError(401, "Нужно войти");
  if (!(await verifyPassword(input.currentPassword, user.passwordHash))) {
    throw new HttpError(400, "Проверьте данные формы", { currentPassword: "Неверный текущий пароль" });
  }
  const passwordHash = await hashPassword(input.newPassword);
  return AppDataSource.transaction(async (manager) => {
    const current = await manager.createQueryBuilder(User, "u").addSelect("u.passwordHash")
      .where("u.id = :userId", { userId }).setLock("pessimistic_write").getOne();
    if (!current || current.isBlocked || current.passwordHash !== user.passwordHash) {
      throw new HttpError(401, "Нужно войти");
    }
    const session = await manager.query(
      'SELECT id FROM auth_sessions WHERE id = $1 AND "userId" = $2 AND "expiresAt" > now() FOR UPDATE',
      [sessionId, userId],
    );
    if (!session.length) throw new HttpError(401, "Нужно войти");
    await manager.update(User, { id: userId }, { passwordHash });
    await manager.query('DELETE FROM auth_sessions WHERE "userId" = $1', [userId]);
    return insertSession(manager, userId);
  });
}

const AVATAR_URL_PREFIX = "/uploads/avatars/";

export async function getAvatarOriginal(userId: string): Promise<string> {
  const user = await AppDataSource.getRepository(User).findOne({
    where: { id: userId },
    select: { avatarOriginalUrl: true },
  });
  const url = user?.avatarOriginalUrl;
  const name = url?.slice(AVATAR_URL_PREFIX.length);
  if (!url?.startsWith(AVATAR_URL_PREFIX) || !name || !UPLOAD_IMAGE_NAME.test(name)) {
    throw new HttpError(404, "Исходник фото не найден");
  }
  return name;
}

/** Удалить файл фото; чужие пути и уже удалённые файлы пропускаем */
async function removeAvatarFile(url: string | null): Promise<void> {
  if (!url?.startsWith(AVATAR_URL_PREFIX)) return;
  await unlink(path.join(AVATARS_DIR, path.basename(url))).catch((error: NodeJS.ErrnoException) => {
    if (error.code !== "ENOENT") logInternalError("Не удалось удалить старое фото профиля", error);
  });
}

export interface AvatarFiles {
  file?: Express.Multer.File[];
  original?: Express.Multer.File[];
}

/**
 * PUT /profile/avatar: новый кадр (file) и кадр на исходнике (crop). С original - новый исходник (загрузка фото),
 * без него - перекадрирование прежнего. Заменённые файлы удаляются. Поля multipart приходят после записи файлов,
 * поэтому кадр проверяется здесь: при ошибке загруженное сразу стирается.
 */
export async function setAvatar(userId: string, files: AvatarFiles | undefined, rawCrop: unknown): Promise<ProfileDto> {
  const file = files?.file?.[0];
  const original = files?.original?.[0];
  const uploaded = [file, original].filter((f) => f !== undefined).map((f) => `${AVATAR_URL_PREFIX}${f.filename}`);
  try {
    if (!file) throw new HttpError(400, "Выберите фото");
    const crop = avatarCropSchema.safeParse(rawCrop);
    if (!crop.success) throw new HttpError(400, "Неверный кадр фото");

    const replaced = await AppDataSource.transaction(async (manager) => {
      const user = await manager.findOne(User, { where: { id: userId }, lock: { mode: "pessimistic_write" } });
      if (!user) throw new HttpError(401, "Нужно войти");
      await manager.update(User, { id: userId }, {
        avatarUrl: `${AVATAR_URL_PREFIX}${file.filename}`,
        avatarCrop: crop.data,
        ...(original && { avatarOriginalUrl: `${AVATAR_URL_PREFIX}${original.filename}` }),
      });
      return [user.avatarUrl, original ? user.avatarOriginalUrl : null];
    });
    await Promise.all(replaced.map(removeAvatarFile));
  } catch (error) {
    await Promise.all(uploaded.map(removeAvatarFile));
    throw error;
  }
  return getProfile(userId);
}

/** DELETE /profile/avatar: вернуть инициалы; кадр и исходник удаляются вместе с фото */
export async function removeAvatar(userId: string): Promise<ProfileDto> {
  const removed = await AppDataSource.transaction(async (manager) => {
    const user = await manager.findOne(User, { where: { id: userId }, lock: { mode: "pessimistic_write" } });
    if (!user) throw new HttpError(401, "Нужно войти");
    await manager.update(User, { id: userId }, { avatarUrl: null, avatarOriginalUrl: null, avatarCrop: null });
    return [user.avatarUrl, user.avatarOriginalUrl];
  });
  await Promise.all(removed.map(removeAvatarFile));
  return getProfile(userId);
}
