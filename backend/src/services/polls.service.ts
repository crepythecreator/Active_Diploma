import { AppDataSource } from "../config/data-source";
import { HttpError } from "../middleware/error";
import { Event, EventStatus, EventType } from "../models/Event";
import { PollVote } from "../models/PollVote";
import type { VoteInput } from "../validators/events.schema";
import { getEvent, type EventDto } from "./events.service";
import { assertCanManageEvent, canManageEvent } from "./eventAccess.service";

/** Голосование для голоса или итогов; черновик и не голосование - «не найдено» */
async function findPoll(eventId: string): Promise<Event> {
  const event = await AppDataSource.getRepository(Event).findOne({ where: { id: eventId }, relations: { organizer: true } });
  if (!event || event.type !== EventType.POLL || event.status === EventStatus.DRAFT) {
    throw new HttpError(404, "Голосование не найдено");
  }
  return event;
}

/**
 * Голос студента: выбор целиком заменяет прежний - так же переголосовывают. Только пока голосование идёт
 * (от startsAt до endsAt). Одновременные запросы одного студента не смешаются: блокировка на пару
 * «голосование + студент» до конца транзакции. Ответ - голосование с результатами (если они видны).
 */
export async function vote(eventId: string, { optionIds }: VoteInput, userId: string): Promise<EventDto> {
  const event = await findPoll(eventId);
  if (await canManageEvent(event, userId)) throw new HttpError(409, "Нельзя голосовать в голосовании, которым вы управляете");
  const now = new Date();
  if (event.status !== EventStatus.ACTIVE || (event.endsAt && event.endsAt <= now)) {
    throw new HttpError(409, "Голосование завершено");
  }
  if (event.startsAt && event.startsAt > now) throw new HttpError(409, "Голосование ещё не началось");

  const poll = event.poll!;
  const chosen = [...new Set(optionIds)];
  const known = new Set(poll.options.map((o) => o.id));
  if (chosen.some((id) => !known.has(id))) throw new HttpError(400, "Такого варианта нет - обновите страницу");
  if (!poll.multiple && chosen.length > 1) throw new HttpError(400, "Можно выбрать только один вариант");

  await AppDataSource.transaction(async (manager) => {
    await manager.query(`SELECT pg_advisory_xact_lock(hashtext($1))`, [`${eventId}:${userId}`]);
    await manager.delete(PollVote, { event: { id: eventId }, user: { id: userId } });
    await manager.insert(
      PollVote,
      chosen.map((optionId) => ({ event: { id: eventId }, user: { id: userId }, optionId })),
    );
  });
  return getEvent(eventId, userId);
}

/** Итоги голосования для организатора */
export interface PollResultsDto {
  votersCount: number;
  options: { id: string; text: string; votes: number }[];
  /** По курсам: сколько проголосовало и голоса по вариантам (id варианта → голосов) */
  byCourse: { course: number; voters: number; votes: Record<string, number> }[];
  /** Голоса по дням (накопительно считает клиент): день по APP_TIMEZONE - «2026-11-07» */
  byDay: { day: string; voters: number }[];
  /** Кто как голосовал - только у открытого голосования; у анонимного - null */
  voters:
    | { userId: string; firstName: string; lastName: string; groupName: string | null; course: number | null; optionIds: string[]; votedAt: Date }[]
    | null;
}

/**
 * Итоги своего голосования (в том числе пока оно идёт): по вариантам, по курсам, по дням и - у открытого -
 * поимённо. Время голоса - последнее переголосование.
 */
export async function pollResults(eventId: string, organizerId: string, timeZone: string): Promise<PollResultsDto> {
  const event = await findPoll(eventId);
  await assertCanManageEvent(event, organizerId);
  const poll = event.poll!;

  const [perOption, perDay, voters] = await Promise.all([
    AppDataSource.query(
      `SELECT "optionId", count(*)::int AS votes FROM poll_votes WHERE "eventId" = $1 GROUP BY "optionId"`,
      [eventId],
    ) as Promise<{ optionId: string; votes: number }[]>,
    AppDataSource.query(
      `SELECT to_char(first_vote AT TIME ZONE $2, 'YYYY-MM-DD') AS day, count(*)::int AS voters
       FROM (SELECT min("createdAt") AS first_vote FROM poll_votes WHERE "eventId" = $1 GROUP BY "userId") t
       GROUP BY 1 ORDER BY 1`,
      [eventId, timeZone],
    ) as Promise<{ day: string; voters: number }[]>,
    AppDataSource.query(
      `SELECT u.id AS "userId", u."firstName", u."lastName", sp."groupName", sp.course,
              array_agg(v."optionId") AS "optionIds", max(v."createdAt") AS "votedAt"
       FROM poll_votes v
       JOIN users u ON u.id = v."userId"
       LEFT JOIN student_profiles sp ON sp."userId" = u.id
       WHERE v."eventId" = $1
       GROUP BY u.id, sp."groupName", sp.course
       ORDER BY u."lastName", u."firstName", u.id`,
      [eventId],
    ) as Promise<NonNullable<PollResultsDto["voters"]>>,
  ]);

  const votes = new Map(perOption.map((r) => [r.optionId, r.votes]));
  // По курсам - из поимённого списка (он уже в памяти): голосов на голосование - не больше числа студентов
  const courses = new Map<number, { course: number; voters: number; votes: Record<string, number> }>();
  for (const v of voters) {
    if (v.course === null) continue;
    const row = courses.get(v.course) ?? courses.set(v.course, { course: v.course, voters: 0, votes: {} }).get(v.course)!;
    row.voters += 1;
    for (const id of v.optionIds) row.votes[id] = (row.votes[id] ?? 0) + 1;
  }

  return {
    votersCount: voters.length,
    options: poll.options.map((o) => ({ id: o.id, text: o.text, votes: votes.get(o.id) ?? 0 })),
    byCourse: [...courses.values()].sort((a, b) => a.course - b.course),
    byDay: perDay,
    voters: poll.anonymous ? null : voters,
  };
}
