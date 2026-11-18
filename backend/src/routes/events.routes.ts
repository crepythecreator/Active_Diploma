import { Router } from "express";
import * as events from "../controllers/events.controller";
import * as notifications from "../controllers/notifications.controller";
import * as registrations from "../controllers/registrations.controller";
import * as students from "../controllers/students.controller";
import * as organizers from "../controllers/organizers.controller";
import { requireAuth } from "../middleware/auth";
import { requireRole } from "../middleware/roles";
import { validate } from "../middleware/validate";
import { Role } from "../models/User";
import {
  attendanceSchema,
  bulkAttendanceSchema,
  createEventSchema,
  updateEventSchema,
  voteSchema,
  winnersSchema,
  prizesSchema,
  eventReviewDecisionSchema,
  eventReportSchema,
} from "../validators/events.schema";
import { notifyParticipantsSchema } from "../validators/notifications.schema";
import { addStudentOrganizerSchema } from "../validators/students.schema";
import { addEventEditorSchema } from "../validators/organizers.schema";

// Приложение открыто только вошедшим; запись текущего пользователя нужна в каждом ответе
export const eventsRoutes = Router()
  .use(requireAuth)
  .get("/", events.listEvents)
  // /mine - раньше /:id, иначе «mine» примут за id
  .get("/mine", requireRole(Role.ORGANIZER), events.listMine)
  .get("/review-access", requireRole(Role.ORGANIZER), events.reviewAccess)
  .get("/review-queue", requireRole(Role.ORGANIZER), events.reviewQueue)
  .post("/", requireRole(Role.ORGANIZER), validate(createEventSchema), events.createEvent)
  .get("/:id", events.getEvent)
  .patch("/:id", requireRole(Role.ORGANIZER), validate(updateEventSchema), events.updateEvent)
  .delete("/:id", requireRole(Role.ORGANIZER), events.deleteEvent)
  .post("/:id/submit-review", requireRole(Role.ORGANIZER), events.submitEventForReview)
  .post("/:id/publish", requireRole(Role.ORGANIZER), events.publishEvent)
  .post("/:id/review", requireRole(Role.ORGANIZER), validate(eventReviewDecisionSchema), events.reviewEvent)
  .put("/:id/pending", requireRole(Role.ORGANIZER), validate(updateEventSchema), events.savePendingChanges)
  .delete("/:id/pending", requireRole(Role.ORGANIZER), events.discardPendingChanges)
  .post("/:id/registration/close", requireRole(Role.ORGANIZER), events.closeRegistration)
  .post("/:id/registration/open", requireRole(Role.ORGANIZER), events.reopenRegistration)
  .get("/:id/registrations", requireRole(Role.ORGANIZER), registrations.listParticipants)
  .post("/:id/notify", requireRole(Role.ORGANIZER), validate(notifyParticipantsSchema), notifications.notifyParticipants)
  .patch("/:id/registrations", requireRole(Role.ORGANIZER), validate(bulkAttendanceSchema), registrations.setAttendanceMany)
  .patch("/:id/registrations/:userId", requireRole(Role.ORGANIZER), validate(attendanceSchema), registrations.setAttendance)
  .get("/:id/student-organizers", requireRole(Role.ORGANIZER), students.listStudentOrganizers)
  .post("/:id/student-organizers", requireRole(Role.ORGANIZER), validate(addStudentOrganizerSchema), students.addStudentOrganizer)
  .delete("/:id/student-organizers/:userId", requireRole(Role.ORGANIZER), students.removeStudentOrganizer)
  .get("/:id/editors", requireRole(Role.ORGANIZER), organizers.listEventEditors)
  .post("/:id/editors", requireRole(Role.ORGANIZER), validate(addEventEditorSchema), organizers.addEventEditor)
  .delete("/:id/editors/:userId", requireRole(Role.ORGANIZER), organizers.removeEventEditor)
  .get("/:id/report", requireRole(Role.ORGANIZER, Role.ADMIN), events.downloadReport)
  .post("/:id/report", requireRole(Role.ORGANIZER, Role.ADMIN), validate(eventReportSchema), events.downloadReport)
  .post("/:id/report/preview", requireRole(Role.ORGANIZER, Role.ADMIN), validate(eventReportSchema), events.previewReport)
  .put("/:id/prizes", requireRole(Role.ORGANIZER), validate(prizesSchema), events.setPrizes)
  .put("/:id/winners", requireRole(Role.ORGANIZER), validate(winnersSchema), events.setWinners)
  .get("/:id/poll-results", requireRole(Role.ORGANIZER), events.pollResults)
  .put("/:id/vote", requireRole(Role.STUDENT), validate(voteSchema), events.vote)
  .post("/:id/register", requireRole(Role.STUDENT), registrations.register)
  .delete("/:id/register", requireRole(Role.STUDENT), registrations.cancel);
