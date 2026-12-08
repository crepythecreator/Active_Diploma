import { Router } from "express";
import * as notifications from "../controllers/notifications.controller";
import { requireAuth } from "../middleware/auth";
import { rateLimit } from "../middleware/rateLimit";
import { validate } from "../middleware/validate";
import { reportProblemSchema } from "../validators/notifications.schema";

const reportLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  key: (req) => req.user!.id,
  message: "Слишком много обращений. Попробуйте позже.",
});

/** Свои уведомления - любому вошедшему */
export const notificationsRoutes = Router()
  .use(requireAuth)
  .get("/", notifications.listMine)
  .post("/problem-reports", validate(reportProblemSchema), reportLimit, notifications.reportProblem)
  .post("/read-all", notifications.markAllRead)
  .patch("/:id/read", notifications.markRead);
