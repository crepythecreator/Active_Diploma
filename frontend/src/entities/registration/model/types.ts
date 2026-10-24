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
