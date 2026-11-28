import { Router } from "express";
import * as categories from "../controllers/categories.controller";
import { requireAuth } from "../middleware/auth";
import { requireRole } from "../middleware/roles";
import { validate } from "../middleware/validate";
import { Role } from "../models/User";
import { assignCategoryOrganizerSchema } from "../validators/categories.schema";

export const categoriesRoutes = Router()
  .use(requireAuth)
  .get("/", categories.listCategories)
  .get("/organizer-access", requireRole(Role.ORGANIZER), categories.listOrganizerCategories)
  .get("/:id/organizers", requireRole(Role.ORGANIZER), categories.listCategoryOrganizers)
  .get("/:id/organizer-candidates", requireRole(Role.ORGANIZER), categories.searchCategoryOrganizerCandidates)
  .post("/:id/organizers", requireRole(Role.ORGANIZER), validate(assignCategoryOrganizerSchema), categories.assignCategoryOrganizer);
