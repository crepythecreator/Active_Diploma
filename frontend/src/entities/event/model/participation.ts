import { plural } from "@/shared/lib";
import type { EventDto, EventFormat } from "./types";

/** Что пользователь может сделать с событием прямо сейчас */
export type Participation = "available" | "registered" | "attended" | "full" | "closed";

export function getParticipation(
  event: Pick<EventDto, "myRegistrationStatus" | "startsAt" | "capacity" | "registeredCount">,
  now = new Date(),
): Participation {
  if (event.myRegistrationStatus === "ATTENDED") return "attended";
  if (event.myRegistrationStatus === "REGISTERED") return "registered";
  if (new Date(event.startsAt) <= now) return "closed";
  if (event.capacity !== null && event.registeredCount >= event.capacity) return "full";
  return "available";
}

/** Подпись кнопки участия */
export const PARTICIPATION_LABEL: Record<Participation, string> = {
  available: "Участвовать",
  registered: "Вы записаны",
  attended: "Вы участвовали",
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
