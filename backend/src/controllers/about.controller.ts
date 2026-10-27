import type { Request, Response } from "express";
import * as aboutService from "../services/about.service";

/** GET /about — итоги сервиса и уровни активиста */
export async function about(_req: Request, res: Response) {
  res.json(await aboutService.about());
}
