/** REGISTERED - записан (без отметки), ATTENDED - пришёл, MISSED - не пришёл (отметил организатор), CANCELED - отменил */
export type RegistrationStatus = "REGISTERED" | "ATTENDED" | "MISSED" | "CANCELED";

/** Строка истории участия студента */
export interface ParticipationItem {
  id: string;
  /** Дата мероприятия (ISO) */
  date: string;
  title: string;
  /** Роль студента на мероприятии: «Волонтёр», «Участник», «Организатор» */
  role?: string;
  /** Место проведения */
  place?: string | null;
  status: RegistrationStatus;
  /** Начисленные баллы (для ATTENDED) */
  points: number;
  /** Призовое место; null - без места */
  award?: { place: number; prize: string } | null;
}

/** Участник мероприятия в списке организатора (GET /events/:id/registrations) */
export interface EventParticipantDto {
  userId: string;
  firstName: string;
  lastName: string;
  avatarUrl: string | null;
  email: string;
  course: number | null;
  groupName: string | null;
  /** REGISTERED - без отметки, ATTENDED - пришёл, MISSED - не пришёл */
  status: Exclude<RegistrationStatus, "CANCELED">;
  /** ISO */
  registeredAt: string;
}

/** Запись текущего студента (GET /registrations/mine) */
export interface RegistrationDto {
  id: string;
  status: RegistrationStatus;
  createdAt: string;
  event: {
    id: string;
    title: string;
    description: string;
    startsAt: string;
    endsAt: string;
    location: string | null;
    points: number;
  };
  /** Призовое место на этом мероприятии; null - без места */
  award: { place: number; prize: string } | null;
}
