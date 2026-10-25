import type { Request, Response } from "express";
import * as categoriesService from "../services/categories.service";

/** GET /categories */
export async function listCategories(_req: Request, res: Response) {
  res.json(await categoriesService.listCategories());
}
