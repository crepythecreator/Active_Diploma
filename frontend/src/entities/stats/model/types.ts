import type { Profile } from "@/entities/user";
import type { RegistrationDto } from "@/entities/registration";

/** Записи: всего (без отменивших), пришли, не пришли; записались на завершённые - знаменатель явки */
export interface AttendanceCounts {
  registered: number;
  attended: number;
  missed: number;
  completedRegistered: number;
}

/** Период статистики: по дате начала мероприятия, [from, to); без границ - всё время */
// type, а не interface: параметры запроса axios - Record<string, unknown>
export type StatsPeriodRange = {
  from?: string;
  to?: string;
};

export interface StatsOverview {
  totals: AttendanceCounts & {
    events: number;
    completed: number;
    active: number;
    canceled: number;
    pointsAwarded: number;
    activeStudents: number;
    students: number;
  };
  /** month - «2026-10» */
  byMonth: (AttendanceCounts & { month: string; events: number })[];
  byCategory: (AttendanceCounts & { id: string; name: string; events: number })[];
  topEvents: (AttendanceCounts & { id: string; title: string; startsAt: string; status: string; organizer: string })[];
  topOrganizers: (AttendanceCounts & { id: string; name: string; department: string | null; events: number })[];
}

export interface GroupStats extends AttendanceCounts {
  groupName: string;
  course: number;
  students: number;
  activeStudents: number;
  /** Баллы студентов группы - всего, не только за период */
  points: number;
}

export interface GroupStudent extends AttendanceCounts {
  id: string;
  firstName: string;
  lastName: string;
  avatarUrl: string | null;
  course: number;
  points: number;
  isBlocked: boolean;
}

export interface StudentStats {
  profile: Profile;
  history: RegistrationDto[];
}

/** Страница «О сервисе» (GET /about): итоги за всё время и уровни активиста */
export interface AboutSummary {
  totals: {
    /** Проведено мероприятий */
    events: number;
    /** Посещений */
    attendances: number;
    /** Студентов, побывавших хотя бы раз */
    students: number;
    /** Начислено баллов */
    points: number;
    organizers: number;
  };
  levels: { name: string; minPoints: number; description: string }[];
}
