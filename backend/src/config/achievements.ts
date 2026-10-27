import { participationHours } from "../utils/participation";

/*
 * Достижения студента. Считаются на лету по посещённым мероприятиям (ATTENDED) - отдельной таблицы нет:
 * снятая организатором отметка убирает и достижение. Дата получения - конец мероприятия, на котором условие
 * выполнилось. Скрытые (hidden) до получения показываются без названия и условия.
 * Новое достижение - объект в ACHIEVEMENTS; иконка - из набора AchievementIcon (на фронте - entities/achievement).
 */

export type AchievementIcon =
  | "flag"
  | "calendar"
  | "trophy"
  | "compass"
  | "heart"
  | "clock"
  | "sparkle"
  | "flame"
  | "sunrise"
  | "bolt";

/** Посещённое мероприятие - всё, что нужно условиям */
export interface AttendedEvent {
  startsAt: Date;
  endsAt: Date;
  /** Когда студент записался */
  registeredAt: Date;
  category: string;
  points: number;
}

export interface AchievementContext {
  /** Посещённые, по дате начала */
  attended: AttendedEvent[];
  /** Часовой пояс университета: «до 10 утра», месяцы */
  timeZone: string;
}

export interface AchievementProgress {
  /** Сколько набрано (для полоски «3 из 5») */
  value: number;
  /** null - ещё не получено */
  unlockedAt: Date | null;
}

export interface AchievementDefinition {
  id: string;
  title: string;
  /** Условие: «Посети 5 мероприятий» */
  description: string;
  icon: AchievementIcon;
  target: number;
  hidden?: boolean;
  evaluate: (ctx: AchievementContext) => AchievementProgress;
}

/** Сколько набрано по ходу посещений и на каком мероприятии впервые достигнута цель */
function cumulative(events: AttendedEvent[], target: number, step: (event: AttendedEvent) => number): AchievementProgress {
  let value = 0;
  let unlockedAt: Date | null = null;
  for (const event of events) {
    value += step(event);
    if (!unlockedAt && value >= target) unlockedAt = event.endsAt;
  }
  return { value, unlockedAt };
}

/** Первое мероприятие, подходящее под условие */
function first(events: AttendedEvent[], test: (event: AttendedEvent) => boolean): AchievementProgress {
  const found = events.find(test);
  return { value: found ? 1 : 0, unlockedAt: found?.endsAt ?? null };
}

/** Час и номер месяца (год × 12 + месяц) в часовом поясе университета */
function local(date: Date, timeZone: string): { hour: number; month: number } {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", { timeZone, year: "numeric", month: "numeric", hour: "numeric", hourCycle: "h23" })
      .formatToParts(date)
      .map((p) => [p.type, Number(p.value)]),
  ) as { year: number; month: number; hour: number };
  return { hour: parts.hour, month: parts.year * 12 + parts.month };
}

const HOUR_MS = 60 * 60 * 1000;

export const ACHIEVEMENTS: AchievementDefinition[] = [
  {
    id: "first-step",
    title: "Первый шаг",
    description: "Посети первое мероприятие",
    icon: "flag",
    target: 1,
    evaluate: ({ attended }) => cumulative(attended, 1, () => 1),
  },
  {
    id: "regular",
    title: "Завсегдатай",
    description: "Посети 5 мероприятий",
    icon: "calendar",
    target: 5,
    evaluate: ({ attended }) => cumulative(attended, 5, () => 1),
  },
  {
    id: "veteran",
    title: "Ветеран Актива",
    description: "Посети 15 мероприятий",
    icon: "trophy",
    target: 15,
    evaluate: ({ attended }) => cumulative(attended, 15, () => 1),
  },
  {
    id: "explorer",
    title: "Разносторонность",
    description: "Побывай на мероприятиях 5 разных направлений",
    icon: "compass",
    target: 5,
    evaluate: ({ attended }) => {
      const seen = new Set<string>();
      return cumulative(attended, 5, (e) => (seen.has(e.category) ? 0 : (seen.add(e.category), 1)));
    },
  },
  {
    id: "volunteer",
    title: "Доброе сердце",
    description: "Посети 3 волонтёрских мероприятия",
    icon: "heart",
    target: 3,
    evaluate: ({ attended }) => cumulative(attended, 3, (e) => (e.category === "Волонтерство" ? 1 : 0)),
  },
  {
    id: "marathon",
    title: "Марафонец",
    description: "Набери 24 часа участия в мероприятиях",
    icon: "clock",
    target: 24,
    evaluate: ({ attended }) => {
      const result = cumulative(attended, 24, (e) => participationHours(e.startsAt, e.endsAt));
      return { ...result, value: Math.floor(result.value) };
    },
  },
  {
    id: "piggy-bank",
    title: "Копилка",
    description: "Заработай 500 баллов за посещения",
    icon: "sparkle",
    target: 500,
    evaluate: ({ attended }) => cumulative(attended, 500, (e) => e.points),
  },
  {
    id: "streak",
    title: "Месяц за месяцем",
    description: "Посещай мероприятия 3 месяца подряд",
    icon: "flame",
    target: 3,
    evaluate: ({ attended, timeZone }) => {
      const months = new Set<number>();
      let best = 0;
      let unlockedAt: Date | null = null;
      for (const event of attended) {
        const month = local(event.startsAt, timeZone).month;
        months.add(month);
        // Самая длинная серия месяцев подряд, в которую входит этот
        let start = month;
        while (months.has(start - 1)) start -= 1;
        let end = month;
        while (months.has(end + 1)) end += 1;
        best = Math.max(best, end - start + 1);
        if (!unlockedAt && best >= 3) unlockedAt = event.endsAt;
      }
      return { value: best, unlockedAt };
    },
  },
  {
    id: "early-bird",
    title: "Ранняя пташка",
    description: "Приди на мероприятие, которое начинается раньше 10 утра",
    icon: "sunrise",
    target: 1,
    hidden: true,
    evaluate: ({ attended, timeZone }) => first(attended, (e) => local(e.startsAt, timeZone).hour < 10),
  },
  {
    id: "last-minute",
    title: "В последний вагон",
    description: "Запишись меньше чем за час до начала - и приди",
    icon: "bolt",
    target: 1,
    hidden: true,
    evaluate: ({ attended }) =>
      first(attended, (e) => e.startsAt.getTime() - e.registeredAt.getTime() <= HOUR_MS && e.registeredAt <= e.startsAt),
  },
];
