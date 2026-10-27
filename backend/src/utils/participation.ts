const HOUR_MS = 60 * 60 * 1000;
// Многодневное мероприятие не считаем сутками напролёт: не больше 8 часов на каждый день
const MAX_HOURS_PER_DAY = 8;

/** Часы одного мероприятия: длительность, но не больше 8 ч на каждые начатые сутки (профиль и достижения) */
export function participationHours(startsAt: Date, endsAt: Date): number {
  const hours = Math.max(0, endsAt.getTime() - startsAt.getTime()) / HOUR_MS;
  return Math.min(hours, Math.ceil(hours / 24) * MAX_HOURS_PER_DAY);
}
