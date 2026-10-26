import { plural } from "@/shared/lib";
import type { EventDto, EventFormat, EventKind } from "./types";

/** Что пользователь может сделать с событием прямо сейчас */
export type Participation = "available" | "registered" | "attended" | "missed" | "full" | "closed";

export function getParticipation(
  event: Pick<EventDto, "myRegistrationStatus" | "startsAt" | "capacity" | "registeredCount" | "registrationDeadline">,
  now = new Date(),
): Participation {
  if (event.myRegistrationStatus === "ATTENDED") return "attended";
  if (event.myRegistrationStatus === "MISSED") return "missed";
  if (event.myRegistrationStatus === "REGISTERED") return "registered";
  if (new Date(registrationClosesAt(event)) <= now) return "closed";
  if (event.capacity !== null && event.registeredCount >= event.capacity) return "full";
  return "available";
}

/** Когда закрывается запись: срок записи или начало мероприятия */
export const registrationClosesAt = (event: Pick<EventDto, "startsAt" | "registrationDeadline">): string =>
  event.registrationDeadline ?? event.startsAt;

/** Отметка посещения открывается за 10 минут до начала (как на сервере) */
export const attendanceOpensAt = (startsAt: string): Date => new Date(new Date(startsAt).getTime() - 10 * 60 * 1000);

/** «Бесплатно», «500 ₽» */
export const formatPrice = (price: number): string =>
  price > 0 ? `${price.toLocaleString("ru-RU")} ₽` : "Бесплатно";

/** Подпись кнопки участия */
export const PARTICIPATION_LABEL: Record<Participation, string> = {
  available: "Участвовать",
  registered: "Вы записаны",
  attended: "Вы участвовали",
  missed: "Отмечено отсутствие",
  full: "Мест нет",
  closed: "Запись закрыта",
};

/** «Осталось 28 мест», «Мест нет», «Без ограничения мест» */
export function formatSeatsLeft(registered: number, capacity: number | null): string {
  if (capacity === null) return "Без ограничения мест";
  const left = Math.max(0, capacity - registered);
  return left === 0 ? "Мест нет" : `Осталось ${left} ${plural(left, ["место", "места", "мест"])}`;
}

export const EVENT_FORMAT_LABEL: Record<EventFormat, string> = {
  OFFLINE: "Офлайн",
  ONLINE: "Онлайн",
  HYBRID: "Гибрид",
};

export const EVENT_KIND_LABEL: Record<EventKind, string> = {
  LECTURE: "Лекция",
  WORKSHOP: "Воркшоп",
  PRACTICUM: "Практикум",
  MASTERCLASS: "Мастер-класс",
  MEETING: "Встреча",
  COMPETITION: "Конкурс",
  HACKATHON: "Хакатон",
  EXCURSION: "Экскурсия",
  CAMPAIGN: "Акция",
  FESTIVAL: "Фестиваль",
};
