import type { Request, Response } from "express";
import { currentUser } from "../middleware/auth";
import { parseOrThrow } from "../middleware/validate";
import * as studentOrganizersService from "../services/studentOrganizers.service";
import { parseEventId } from "../validators/events.schema";
import { parseStudentId, studentSearchSchema } from "../validators/students.schema";

/** GET /students?q= - ORGANIZER: поиск студентов для команды */
export async function searchStudents(req: Request, res: Response) {
  const { q } = parseOrThrow(studentSearchSchema, req.query);
  res.json(await studentOrganizersService.searchStudents(q));
}

/** GET /events/:id/student-organizers - ORGANIZER, своё */
export async function listStudentOrganizers(req: Request, res: Response) {
  res.json(await studentOrganizersService.list(parseEventId(req.params.id), currentUser(req).id));
}

/** POST /events/:id/student-organizers - в ответе команда целиком */
export async function addStudentOrganizer(req: Request, res: Response) {
  res.json(await studentOrganizersService.add(parseEventId(req.params.id), currentUser(req).id, req.body.userId));
}

/** DELETE /events/:id/student-organizers/:userId - в ответе команда целиком */
export async function removeStudentOrganizer(req: Request, res: Response) {
  res.json(
    await studentOrganizersService.remove(parseEventId(req.params.id), currentUser(req).id, parseStudentId(req.params.userId)),
  );
}
