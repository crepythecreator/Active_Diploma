export type RegistrationStatus = "REGISTERED" | "ATTENDED" | "CANCELED";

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
}
