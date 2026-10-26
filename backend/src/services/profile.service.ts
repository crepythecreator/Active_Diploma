import { AppDataSource } from "../config/data-source";
import { ACTIVIST_LEVELS, levelOf, type ActivistLevel } from "../config/levels";
import { resolveNotificationSettings, type NotificationTopic } from "../config/notificationTopics";
import { EventRegistration, RegistrationStatus } from "../models/EventRegistration";
import { HttpError } from "../middleware/error";
import { OrganizerProfile } from "../models/OrganizerProfile";
import { StudentProfile } from "../models/StudentProfile";
import { Role, User } from "../models/User";
import { hashPassword, verifyPassword } from "../utils/password";
import type { ChangePasswordInput, UpdateProfileInput } from "../validators/profile.schema";

/** Свой профиль (Profile на фронте): общие поля + профиль студента и/или организатора */
export interface ProfileDto {
  id: string;
  email: string;
  login: string;
  firstName: string;
  lastName: string;
  roles: Role[];
  studentProfile: StudentProfileDto | null;
  organizerProfile: { department: string } | null;
  /** Включены ли разделы уведомлений; отключённые не приходят */
  notificationSettings: Record<NotificationTopic, boolean>;
}

/** number — порядковый номер уровня с 1 («Активист · уровень 3») */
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
  /** null — максимальный уровень */
  nextLevel: LevelDto | null;
}

const HOUR_MS = 60 * 60 * 1000;
// Многодневное мероприятие не считаем сутками напролёт: не больше 8 часов на каждый день
const MAX_HOURS_PER_DAY = 8;

/** Часы одного мероприятия: длительность, но не больше 8 ч на каждые начатые сутки */
function participationHours(startsAt: Date, endsAt: Date): number {
  const hours = Math.max(0, endsAt.getTime() - startsAt.getTime()) / HOUR_MS;
  return Math.min(hours, Math.ceil(hours / 24) * MAX_HOURS_PER_DAY);
}

/** Сколько мероприятий посещено и сколько часов это заняло */
async function attendanceStats(userId: string): Promise<{ eventsCount: number; helpHours: number }> {
  const attended = await AppDataSource.getRepository(EventRegistration).find({
    where: { user: { id: userId }, status: RegistrationStatus.ATTENDED },
    relations: { event: true },
    select: { id: true, event: { id: true, startsAt: true, endsAt: true } },
  });
  // Записаться можно только на опубликованное — у него даты есть всегда; проверка — для типов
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
 * Имя, фамилия, настройки уведомлений; курс и группа — только студенту; подразделение — только организатору.
 * Email, логин и баллы здесь не меняются (баллы — только отметкой посещения).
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
      if (!profile) throw new HttpError(409, "Профиль студента не найден — обратитесь к администратору");
      Object.assign(profile, input.studentProfile);
      await manager.save(StudentProfile, profile);
    }

    if (input.organizerProfile) {
      if (!user.roles.includes(Role.ORGANIZER)) throw new HttpError(403, "У вас нет профиля организатора");
      // Роль могли выдать без подразделения — тогда профиль создаётся при первом заполнении
      const profile = user.organizerProfile ?? manager.create(OrganizerProfile, { user });
      if (input.organizerProfile.department !== undefined) profile.department = input.organizerProfile.department;
      if (!profile.department) throw new HttpError(400, "Проверьте данные формы", { "organizerProfile.department": "Укажите подразделение" });
      await manager.save(OrganizerProfile, profile);
    }
  });
  return getProfile(userId);
}

/** Смена пароля: нужен текущий пароль */
export async function changePassword(userId: string, input: ChangePasswordInput): Promise<void> {
  const users = AppDataSource.getRepository(User);
  const user = await users.createQueryBuilder("u").addSelect("u.passwordHash").where("u.id = :userId", { userId }).getOne();
  if (!user) throw new HttpError(401, "Нужно войти");
  if (!(await verifyPassword(input.currentPassword, user.passwordHash))) {
    throw new HttpError(400, "Проверьте данные формы", { currentPassword: "Неверный текущий пароль" });
  }
  await users.update({ id: userId }, { passwordHash: await hashPassword(input.newPassword) });
}
