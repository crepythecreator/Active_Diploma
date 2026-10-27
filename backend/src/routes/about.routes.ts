import { Router } from "express";
import * as about from "../controllers/about.controller";
import { requireAuth } from "../middleware/auth";

/** Страница «О сервисе» — всем вошедшим */
export const aboutRoutes = Router().use(requireAuth).get("/", about.about);
