import { z } from "zod";
import { HttpError } from "../middleware/error";

/** GET /students?q= - поиск студентов для команды организаторов */
export const studentSearchSchema = z.object({
  q: z.string().trim().min(2, "Введите хотя бы 2 символа").max(100),
});

/** POST /events/:id/student-organizers */
export const addStudentOrganizerSchema = z.strictObject({
  userId: z.uuid({ error: "Неверный идентификатор студента" }),
});

/** :userId студента; не UUID - «не найден» */
export function parseStudentId(value: unknown): string {
  const id = z.uuid().safeParse(value);
  if (!id.success) throw new HttpError(404, "Студент не найден");
  return id.data;
}

export type StudentSearchQuery = z.infer<typeof studentSearchSchema>;
