import { HttpError } from "../middleware/error";

/** Адрес загруженной обложки для Event.coverUrl */
export function coverUrlOf(file: Express.Multer.File | undefined): { url: string } {
  if (!file) throw new HttpError(400, "Выберите файл обложки");
  return { url: `/uploads/covers/${file.filename}` };
}
