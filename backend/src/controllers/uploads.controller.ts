import type { Request, Response } from "express";
import * as uploadsService from "../services/uploads.service";

/** POST /uploads/cover - ORGANIZER; multipart, поле file */
export function uploadCover(req: Request, res: Response) {
  res.status(201).json(uploadsService.coverUrlOf(req.file));
}
