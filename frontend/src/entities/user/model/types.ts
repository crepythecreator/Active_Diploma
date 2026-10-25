/** Уровень активиста; пороги задаёт сервер (backend/src/config/levels.ts) */
export interface ActivistLevel {
  name: string;
  minPoints: number;
  /** Порядковый номер с 1: «Активист · уровень 3» */
  number: number;
}

export interface StudentProfile {
  course: number;
  groupName: string;
  points: number;
  /** Посещённые мероприятия */
  eventsCount: number;
  /** Часы участия по посещённым мероприятиям (не больше 8 ч на день) */
  helpHours: number;
  level: ActivistLevel;
  /** null — максимальный уровень */
  nextLevel: ActivistLevel | null;
}

export interface OrganizerProfile {
  department: string;
}

/** Свой профиль (GET /profile): общие поля + профиль студента и/или организатора */
export interface Profile {
  id: string;
  email: string;
  login: string;
  firstName: string;
  lastName: string;
  roles: ("STUDENT" | "ORGANIZER" | "ADMIN")[];
  studentProfile: StudentProfile | null;
  organizerProfile: OrganizerProfile | null;
}

export type ProfileUpdate = Partial<Pick<Profile, "firstName" | "lastName">> & {
  studentProfile?: Partial<Pick<StudentProfile, "course" | "groupName">>;
  organizerProfile?: Partial<OrganizerProfile>;
};
