import { Router } from "express";
import * as profile from "../controllers/profile.controller";
import { requireAuth } from "../middleware/auth";
import { validate } from "../middleware/validate";
import { changePasswordSchema, updateProfileSchema } from "../validators/profile.schema";

export const profileRoutes = Router()
  .use(requireAuth)
  .get("/", profile.getProfile)
  .patch("/", validate(updateProfileSchema), profile.updateProfile)
  .post("/password", validate(changePasswordSchema), profile.changePassword);
