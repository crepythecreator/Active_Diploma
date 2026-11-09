import { formatDayMonthTime, plural } from "@/shared/lib";
import type { EventDto } from "./types";

/** Где голосование во времени: ещё не началось, идёт, завершено */
export type PollPhase = "upcoming" | "open" | "closed";

export function getPollPhase(event: Pick<EventDto, "status" | "startsAt" | "endsAt">, now = new Date()): PollPhase {
  if (event.status === "COMPLETED" || new Date(event.endsAt) <= now) return "closed";
  if (new Date(event.startsAt) > now) return "upcoming";
  return "open";
}

/** «Голосование до 9 ноября, 18:00» / «Начнётся 10 ноября, 12:00» / «Завершено 9 ноября, 18:00» */
export function formatPollWindow(event: Pick<EventDto, "status" | "startsAt" | "endsAt">, now = new Date()): string {
  const phase = getPollPhase(event, now);
  if (phase === "upcoming") return `Начнётся ${formatDayMonthTime(event.startsAt)}`;
  if (phase === "closed") return `Завершено ${formatDayMonthTime(event.endsAt)}`;
  return `Голосование до ${formatDayMonthTime(event.endsAt)}`;
}

/** Подпись типа на обложке и метках */
export const POLL_LABEL = "Голосование";

/** Доля голосов варианта от проголосовавших, целые проценты (при множественном выборе сумма больше 100) */
export const votePercent = (votes: number, voters: number) => (voters > 0 ? Math.round((votes / voters) * 100) : 0);

/** Доля прошедшего времени голосования, 0-1 - для полосы «сколько осталось» */
export function pollElapsed(event: Pick<EventDto, "startsAt" | "endsAt">, now = Date.now()): number {
  const start = new Date(event.startsAt).getTime();
  const end = new Date(event.endsAt).getTime();
  if (end <= start) return 1;
  return Math.min(1, Math.max(0, (now - start) / (end - start)));
}

/** «До окончания 2 дня», «До окончания 5 часов»; до начала - «До начала 3 дня» */
export function formatPollTimeLeft(event: Pick<EventDto, "status" | "startsAt" | "endsAt">, now = new Date()): string {
  const phase = getPollPhase(event, now);
  if (phase === "closed") return "Голосование завершено";
  const target = new Date(phase === "upcoming" ? event.startsAt : event.endsAt).getTime();
  const minutes = Math.max(1, Math.round((target - now.getTime()) / 60_000));
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  const dayText = `${days} ${plural(days, ["день", "дня", "дней"])}`;
  // От трёх дней - только дни; меньше - с часами («1 день 23 ч»), меньше часа - минуты
  const span =
    days >= 3 || (days > 0 && hours === 0) ? dayText
    : days > 0 ? `${dayText} ${hours} ч`
    : minutes >= 60 ? `${hours} ${plural(hours, ["час", "часа", "часов"])}`
    : `${minutes} ${plural(minutes, ["минута", "минуты", "минут"])}`;
  // «До окончания» - без согласования «остался/осталась» с днями и минутами
  return phase === "upcoming" ? `До начала ${span}` : `До окончания ${span}`;
}
