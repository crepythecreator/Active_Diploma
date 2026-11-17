import { Router } from "express";
import * as organizers from "../controllers/organizers.controller";
import { requireAuth } from "../middleware/auth";
import { requireRole } from "../middleware/roles";
import { Role } from "../models/User";

export const organizersRoutes = Router()
  .use(requireAuth)
  .get("/", requireRole(Role.ORGANIZER), organizers.searchOrganizers);
