import { Router } from "express";
import * as achievements from "../controllers/achievements.controller";
import { requireAuth } from "../middleware/auth";
import { requireRole } from "../middleware/roles";
import { Role } from "../models/User";

/** Достижения - студентам */
export const achievementsRoutes = Router().use(requireAuth, requireRole(Role.STUDENT)).get("/mine", achievements.listMine);
