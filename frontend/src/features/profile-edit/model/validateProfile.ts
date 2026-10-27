import type { Profile, ProfileUpdate } from "@/entities/user";

/** Поля формы как строки; курс - "1"–"6" */
export interface ProfileValues {
  firstName: string;
  lastName: string;
  course: string;
  groupName: string;
  department: string;
}

/** Ключи - как в ошибках API («studentProfile.groupName»), чтобы ошибки сервера легли на те же поля */
export type ProfileErrors = Partial<Record<"firstName" | "lastName" | "studentProfile.course" | "studentProfile.groupName" | "organizerProfile.department", string>>;

export const profileValues = (profile: Profile): ProfileValues => ({
  firstName: profile.firstName,
  lastName: profile.lastName,
  course: String(profile.studentProfile?.course ?? ""),
  groupName: profile.studentProfile?.groupName ?? "",
  department: profile.organizerProfile?.department ?? "",
});

// Те же правила, что в backend/src/validators/profile.schema.ts
export function validateProfile(v: ProfileValues, profile: Profile): ProfileErrors {
  const e: ProfileErrors = {};
  if (!v.firstName.trim()) e.firstName = "Введите имя";
  else if (v.firstName.trim().length > 100) e.firstName = "Не длиннее 100 символов";
  if (!v.lastName.trim()) e.lastName = "Введите фамилию";
  else if (v.lastName.trim().length > 100) e.lastName = "Не длиннее 100 символов";
  if (profile.studentProfile) {
    if (!v.groupName.trim()) e["studentProfile.groupName"] = "Введите группу";
    else if (v.groupName.trim().length > 50) e["studentProfile.groupName"] = "Не длиннее 50 символов";
  }
  if (profile.roles.includes("ORGANIZER")) {
    if (!v.department.trim()) e["organizerProfile.department"] = "Укажите подразделение";
    else if (v.department.trim().length > 255) e["organizerProfile.department"] = "Не длиннее 255 символов";
  }
  return e;
}

/** Что отправить: только профили, которые у пользователя есть */
export function toProfileUpdate(v: ProfileValues, profile: Profile): ProfileUpdate {
  return {
    firstName: v.firstName.trim(),
    lastName: v.lastName.trim(),
    ...(profile.studentProfile && { studentProfile: { course: Number(v.course), groupName: v.groupName.trim() } }),
    ...(profile.roles.includes("ORGANIZER") && { organizerProfile: { department: v.department.trim() } }),
  };
}
