import type { Request, Response } from "express";
import { currentUser } from "../middleware/auth";
import { parseOrThrow } from "../middleware/validate";
import { env } from "../config/env";
import * as eventsService from "../services/events.service";
import * as pollsService from "../services/polls.service";
import * as winnersService from "../services/winners.service";
import * as reportsService from "../services/reports.service";
import { listResponsibleCategories } from "../services/categoryOrganizers.service";
import { eventsQuerySchema, myEventsQuerySchema, parseEventId, type EventReportField } from "../validators/events.schema";

/** GET /events - доска */
export async function listEvents(req: Request, res: Response) {
  const query = parseOrThrow(eventsQuerySchema, req.query);
  res.json(await eventsService.listEvents(query, currentUser(req).id));
}

/** GET /events/:id */
export async function getEvent(req: Request, res: Response) {
  res.json(await eventsService.getEvent(parseEventId(req.params.id), currentUser(req).id));
}

/** GET /events/mine - ORGANIZER */
export async function listMine(req: Request, res: Response) {
  const query = parseOrThrow(myEventsQuerySchema, req.query);
  res.json(await eventsService.listMine(query, currentUser(req).id));
}

/** GET /events/review-queue — назначенные текущему пользователю заявки. */
export async function reviewQueue(req: Request, res: Response) {
  res.json(await eventsService.listReviewQueue(currentUser(req).id));
}

/** GET /events/review-access — показывать ли текущему организатору раздел проверки. */
export async function reviewAccess(req: Request, res: Response) {
  const categories = await listResponsibleCategories(currentUser(req).id);
  res.json({ canReview: categories.length > 0, categories });
}

/** POST /events - ORGANIZER, новый черновик */
export async function createEvent(req: Request, res: Response) {
  res.status(201).json(await eventsService.createEvent(req.body, currentUser(req).id));
}

/** PATCH /events/:id - ORGANIZER, своё */
export async function updateEvent(req: Request, res: Response) {
  res.json(await eventsService.updateEvent(parseEventId(req.params.id), req.body, currentUser(req).id));
}

/** POST /events/:id/submit-review - ORGANIZER, отправить свой черновик ответственному. */
export async function submitEventForReview(req: Request, res: Response) {
  res.json(await eventsService.submitEventForReview(parseEventId(req.params.id), currentUser(req).id));
}

/** POST /events/:id/publish - владелец публикует одобренный черновик. */
export async function publishEvent(req: Request, res: Response) {
  res.json(await eventsService.publishEvent(parseEventId(req.params.id), currentUser(req).id));
}

/** POST /events/:id/review — одобрить публикацию или вернуть с комментарием. */
export async function reviewEvent(req: Request, res: Response) {
  res.json(await eventsService.reviewEvent(parseEventId(req.params.id), req.body, currentUser(req).id));
}

/** DELETE /events/:id - ORGANIZER, свой черновик */
export async function deleteEvent(req: Request, res: Response) {
  await eventsService.deleteEvent(parseEventId(req.params.id), currentUser(req).id);
  res.status(204).end();
}

/** POST /events/:id/registration/close - ORGANIZER: закрыть запись досрочно */
export async function closeRegistration(req: Request, res: Response) {
  res.json(await eventsService.closeRegistration(parseEventId(req.params.id), currentUser(req).id));
}

/** POST /events/:id/registration/open - ORGANIZER: открыть запись снова (до начала) */
export async function reopenRegistration(req: Request, res: Response) {
  res.json(await eventsService.reopenRegistration(parseEventId(req.params.id), currentUser(req).id));
}

/** PUT /events/:id/pending - ORGANIZER: сохранить правки опубликованного в черновик (студенты их не видят) */
export async function savePendingChanges(req: Request, res: Response) {
  res.json(await eventsService.savePendingChanges(parseEventId(req.params.id), req.body, currentUser(req).id));
}

/** DELETE /events/:id/pending - ORGANIZER: отменить неопубликованные правки */
export async function discardPendingChanges(req: Request, res: Response) {
  res.json(await eventsService.discardPendingChanges(parseEventId(req.params.id), currentUser(req).id));
}

/** PUT /events/:id/vote - STUDENT: голос или переголосование */
export async function vote(req: Request, res: Response) {
  res.json(await pollsService.vote(parseEventId(req.params.id), req.body, currentUser(req).id));
}

/** GET /events/:id/poll-results - ORGANIZER, своё голосование: итоги */
export async function pollResults(req: Request, res: Response) {
  res.json(await pollsService.pollResults(parseEventId(req.params.id), currentUser(req).id, env.APP_TIMEZONE));
}

/** PUT /events/:id/winners - ORGANIZER, своё: призёры целиком */
export async function setWinners(req: Request, res: Response) {
  res.json(await winnersService.setWinners(parseEventId(req.params.id), req.body, currentUser(req).id));
}

/** PUT /events/:id/prizes - ORGANIZER, своё опубликованное или завершённое: призы */
export async function setPrizes(req: Request, res: Response) {
  res.json(await winnersService.setPrizes(parseEventId(req.params.id), req.body, currentUser(req).id));
}

/** GET/POST /events/:id/report — готовый или настроенный отчёт .xlsx для организатора/администратора. */
export async function downloadReport(req: Request, res: Response) {
  const actor = currentUser(req);
  const report = await reportsService.eventReport(
    parseEventId(req.params.id),
    actor.id,
    actor.roles,
    (req.body as { fields?: EventReportField[] } | undefined)?.fields,
  );
  res
    .type("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")
    .attachment(report.fileName)
    .send(report.buffer);
}

/** POST /events/:id/report/preview — реальные значения выбранных колонок до скачивания. */
export async function previewReport(req: Request, res: Response) {
  const actor = currentUser(req);
  res.json(
    await reportsService.eventReportPreview(
      parseEventId(req.params.id),
      actor.id,
      actor.roles,
      (req.body as { fields: EventReportField[] }).fields,
    ),
  );
}
