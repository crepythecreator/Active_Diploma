/**
 * Уровни активиста по баллам (StudentProfile.points). Порядок — по возрастанию minPoints.
 * Баллы только копятся, поэтому уровень не понижается.
 */
export const ACTIVIST_LEVELS = [
  { name: "Новичок", minPoints: 0, description: "Первые шаги в студенческой жизни" },
  { name: "Участник", minPoints: 100, description: "Уже побывал на нескольких мероприятиях" },
  { name: "Активист", minPoints: 300, description: "Регулярно участвует и помогает" },
  { name: "Лидер", minPoints: 600, description: "Задаёт темп и вовлекает других" },
  { name: "Наставник", minPoints: 1000, description: "Делится опытом и ведёт за собой" },
  { name: "Легенда университета", minPoints: 1500, description: "Максимальный уровень" },
] as const;

export type ActivistLevel = (typeof ACTIVIST_LEVELS)[number];

/** Текущий уровень и следующий (null — максимальный) */
export function levelOf(points: number): { level: ActivistLevel; nextLevel: ActivistLevel | null } {
  let current = 0;
  while (current + 1 < ACTIVIST_LEVELS.length && points >= ACTIVIST_LEVELS[current + 1].minPoints) current += 1;
  return { level: ACTIVIST_LEVELS[current], nextLevel: ACTIVIST_LEVELS[current + 1] ?? null };
}
