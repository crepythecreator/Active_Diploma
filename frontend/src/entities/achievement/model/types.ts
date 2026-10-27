/** Иконка достижения - из набора, чтобы сервер не присылал картинки; secret - скрытое, пока не получено */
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
  | "bolt"
  | "secret";

/** Достижение студента (GET /achievements/mine); условия - на сервере, config/achievements.ts */
export interface Achievement {
  id: string;
  /** У скрытого не полученного - «Секретное достижение» */
  title: string;
  /** Условие: «Посети 5 мероприятий» */
  description: string;
  icon: AchievementIcon;
  /** Скрытое: до получения без названия и условия */
  hidden: boolean;
  unlocked: boolean;
  /** ISO; когда получено (конец мероприятия, на котором выполнилось условие) */
  unlockedAt: string | null;
  /** Набрано из target: «3 из 5» */
  progress: number;
  target: number;
}

export interface AchievementsSummary {
  items: Achievement[];
  unlocked: number;
  total: number;
}
