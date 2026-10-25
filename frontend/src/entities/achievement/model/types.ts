/** Иконка достижения — из набора, чтобы сервер не присылал картинки */
export type AchievementIcon = "heart" | "flag" | "flame";

/** Полученное достижение студента. Логика выдачи — позже, сейчас список всегда пуст */
export interface Achievement {
  id: string;
  title: string;
  /** За что получено: «36 часов волонтёрской помощи» */
  description: string;
  icon: AchievementIcon;
}
