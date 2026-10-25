import { AppDataSource } from "../config/data-source";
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
  studentProfile: { course: number; groupName: string; points: number } | null;
  organizerProfile: { department: string } | null;
}

const toProfile = (user: User): ProfileDto => ({
  id: user.id,
  email: user.email,
  login: user.login,
  firstName: user.firstName,
  lastName: user.lastName,
  roles: user.roles,
  studentProfile: user.studentProfile
    ? { course: user.studentProfile.course, groupName: user.studentProfile.groupName, points: user.studentProfile.points }
    : null,
  organizerProfile: user.organizerProfile ? { department: user.organizerProfile.department } : null,
});

const withProfiles = { studentProfile: true, organizerProfile: true } as const;

export async function getProfile(userId: string): Promise<ProfileDto> {
  const user = await AppDataSource.getRepository(User).findOne({ where: { id: userId }, relations: withProfiles });
  if (!user) throw new HttpError(401, "Нужно войти");
  return toProfile(user);
}

/**
 * Имя, фамилия; курс и группа — только студенту; подразделение — только организатору.
 * Email, логин и баллы здесь не меняются (баллы — только отметкой посещения).
 */
export async function updateProfile(userId: string, input: UpdateProfileInput): Promise<ProfileDto> {
  await AppDataSource.transaction(async (manager) => {
    const user = await manager.findOne(User, { where: { id: userId }, relations: withProfiles });
    if (!user) throw new HttpError(401, "Нужно войти");

    if (input.firstName !== undefined) user.firstName = input.firstName;
    if (input.lastName !== undefined) user.lastName = input.lastName;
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
