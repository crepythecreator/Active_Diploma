import { Router } from "express";
import * as categories from "../controllers/categories.controller";
import { requireAuth } from "../middleware/auth";

export const categoriesRoutes = Router().use(requireAuth).get("/", categories.listCategories);
