import { Router } from "express";
import * as uploads from "../controllers/uploads.controller";
import { requireAuth } from "../middleware/auth";
import { requireRole } from "../middleware/roles";
import { uploadCover } from "../middleware/upload";
import { Role } from "../models/User";
import { rateLimit } from "../middleware/rateLimit";

const coverLimit = rateLimit({
  windowMs: 24 * 60 * 60 * 1000,
  max: 30,
  key: (req) => req.user!.id,
  message: "Достигнут дневной лимит загрузки обложек.",
});

export const uploadsRoutes = Router().use(requireAuth).post("/cover", requireRole(Role.ORGANIZER), coverLimit, uploadCover, uploads.uploadCover);
