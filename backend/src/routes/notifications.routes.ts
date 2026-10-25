import { Router } from "express";
import * as notifications from "../controllers/notifications.controller";
import { requireAuth } from "../middleware/auth";

/** Свои уведомления — любому вошедшему */
export const notificationsRoutes = Router()
  .use(requireAuth)
  .get("/", notifications.listMine)
  .post("/read-all", notifications.markAllRead)
  .patch("/:id/read", notifications.markRead);
