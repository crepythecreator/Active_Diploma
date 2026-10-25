import { Router } from "express";
import * as registrations from "../controllers/registrations.controller";
import { requireAuth } from "../middleware/auth";
import { requireRole } from "../middleware/roles";
import { Role } from "../models/User";

export const registrationsRoutes = Router()
  .use(requireAuth, requireRole(Role.STUDENT))
  .get("/mine", registrations.listMine);
