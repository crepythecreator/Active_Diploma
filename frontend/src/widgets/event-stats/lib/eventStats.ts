import type { EventDto } from "@/entities/event";
import type { EventParticipantDto } from "@/entities/registration";

export interface DayPoint {
  /** Полночь дня (локальное время) */
  date: Date;
  /** Записались в этот день */
  added: number;
  /** Всего к концу дня */
  total: number;
}

export interface SegmentStats {
  registered: number;
  attended: number;
  missed: number;
}

export interface EventStats {
  /** Заняли место: все, кроме отменивших */
  registered: number;
  attended: number;
  /** Организатор отметил «не пришли» */
  missed: number;
  /** Без отметки посещения */
  unmarked: number;
  canceled: number;
  capacity: number | null;
  /** Пришли / записались; null - никто не записался */
  attendanceRate: number | null;
  /** Записались / мест; null - без лимита */
  fillRate: number | null;
  pointsAwarded: number;
  /** Запись по дням: от первой записи до дня начала, без пропусков */
  byDay: DayPoint[];
  /** По курсам, от 1-го; без курса - в конце (course: null) */
  byCourse: (SegmentStats & { course: number | null })[];
  /** По группам, больше записавшихся - выше */
  byGroup: (SegmentStats & { groupName: string | null })[];
}

const DAY_MS = 86_400_000;
const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

function segments<K>(participants: EventParticipantDto[], keyOf: (p: EventParticipantDto) => K): Map<K, SegmentStats> {
  const map = new Map<K, SegmentStats>();
  for (const p of participants) {
    const s = map.get(keyOf(p)) ?? { registered: 0, attended: 0, missed: 0 };
    s.registered += 1;
    if (p.status === "ATTENDED") s.attended += 1;
    if (p.status === "MISSED") s.missed += 1;
    map.set(keyOf(p), s);
  }
  return map;
}

/** Запись по дням: сколько добавилось и сколько всего - накопительно, дни без записей тоже есть */
function registrationsByDay(participants: EventParticipantDto[], startsAt: string | null): DayPoint[] {
  if (participants.length === 0) return [];
  const days = participants.map((p) => startOfDay(new Date(p.registeredAt)).getTime());
  const first = Math.min(...days);
  const last = Math.max(...days, startsAt ? startOfDay(new Date(startsAt)).getTime() : first);
  const counts = new Map<number, number>();
  for (const d of days) counts.set(d, (counts.get(d) ?? 0) + 1);

  const points: DayPoint[] = [];
  let total = 0;
  // Шагаем по датам, а не по миллисекундам: в дни перевода часов сутки не равны 24 ч
  for (let d = new Date(first); d.getTime() <= last; d = startOfDay(new Date(d.getTime() + DAY_MS + 3_600_000))) {
    const added = counts.get(d.getTime()) ?? 0;
    total += added;
    points.push({ date: d, added, total });
  }
  return points;
}

/** Итоги мероприятия по списку участников (тот же кэш, что у отметки - цифры меняются сразу) */
export function eventStats(
  event: Pick<EventDto, "capacity" | "points" | "startsAt" | "canceledCount">,
  participants: EventParticipantDto[],
): EventStats {
  const registered = participants.length;
  const attended = participants.filter((p) => p.status === "ATTENDED").length;
  const missed = participants.filter((p) => p.status === "MISSED").length;

  const byCourse = [...segments(participants, (p) => p.course)]
    .map(([course, s]) => ({ course, ...s }))
    .sort((a, b) => (a.course ?? Infinity) - (b.course ?? Infinity));
  const byGroup = [...segments(participants, (p) => p.groupName)]
    .map(([groupName, s]) => ({ groupName, ...s }))
    .sort((a, b) => b.registered - a.registered || b.attended - a.attended);

  return {
    registered,
    attended,
    missed,
    unmarked: registered - attended - missed,
    canceled: event.canceledCount ?? 0,
    capacity: event.capacity,
    attendanceRate: registered > 0 ? attended / registered : null,
    fillRate: event.capacity ? registered / event.capacity : null,
    pointsAwarded: attended * event.points,
    byDay: registrationsByDay(participants, event.startsAt),
    byCourse,
    byGroup,
  };
}

/** «70%» */
export const formatPercent = (rate: number) => `${Math.round(rate * 100)}%`;
