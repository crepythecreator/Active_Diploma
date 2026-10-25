import { Router } from "express";
import * as uploads from "../controllers/uploads.controller";
import { requireAuth } from "../middleware/auth";
import { requireRole } from "../middleware/roles";
import { uploadCover } from "../middleware/upload";
import { Role } from "../models/User";

export const uploadsRoutes = Router().use(requireAuth).post("/cover", requireRole(Role.ORGANIZER), uploadCover, uploads.uploadCover);
