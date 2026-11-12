import type { ParticipationItem, RegistrationDto } from "./types";

/** Запись из API → строка истории участия (ParticipationHistory) */
export const toParticipationItem = (r: RegistrationDto): ParticipationItem => ({
  id: r.id,
  date: r.event.startsAt,
  title: r.event.title,
  place: r.event.location,
  status: r.status,
  points: r.event.points,
  award: r.award,
});
