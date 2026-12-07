import { Router } from "express";
import * as profile from "../controllers/profile.controller";
import { requireAuth } from "../middleware/auth";
import { uploadAvatar } from "../middleware/upload";
import { validate } from "../middleware/validate";
import { changePasswordSchema, updateProfileSchema } from "../validators/profile.schema";
import { rateLimit } from "../middleware/rateLimit";

const avatarLimit = rateLimit({ windowMs: 60 * 60 * 1000, max: 20, key: (req) => req.user!.id });
const passwordLimit = rateLimit({ windowMs: 15 * 60 * 1000, max: 10, key: (req) => req.user!.id });

export const profileRoutes = Router()
  .use(requireAuth)
  .get("/", profile.getProfile)
  .patch("/", validate(updateProfileSchema), profile.updateProfile)
  .post("/password", passwordLimit, validate(changePasswordSchema), profile.changePassword)
  .get("/avatar/original", profile.getAvatarOriginal)
  .put("/avatar", avatarLimit, uploadAvatar, profile.setAvatar)
  .delete("/avatar", profile.removeAvatar);
