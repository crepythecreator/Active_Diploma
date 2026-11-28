import type { Request, Response } from "express";
import { currentUser } from "../middleware/auth";
import { parseOrThrow } from "../middleware/validate";
import * as categoryOrganizers from "../services/categoryOrganizers.service";
import * as categoriesService from "../services/categories.service";
import { categoryOrganizerSearchSchema, parseCategoryIdParam } from "../validators/categories.schema";

/** GET /categories */
export async function listCategories(_req: Request, res: Response) {
  res.json(await categoriesService.listCategories());
}

export async function listOrganizerCategories(req: Request, res: Response) {
  res.json(await categoryOrganizers.listOrganizerCategories(currentUser(req).id));
}

export async function listCategoryOrganizers(req: Request, res: Response) {
  res.json(await categoryOrganizers.listCategoryOrganizers(parseCategoryIdParam(req.params.id), currentUser(req).id));
}

export async function searchCategoryOrganizerCandidates(req: Request, res: Response) {
  const { q } = parseOrThrow(categoryOrganizerSearchSchema, req.query);
  res.json(await categoryOrganizers.searchCategoryOrganizerCandidates(parseCategoryIdParam(req.params.id), currentUser(req).id, q));
}

export async function assignCategoryOrganizer(req: Request, res: Response) {
  await categoryOrganizers.assignCategoryOrganizer(parseCategoryIdParam(req.params.id), currentUser(req).id, req.body.userId);
  res.status(204).end();
}
