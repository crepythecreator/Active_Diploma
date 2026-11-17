import { Router } from "express";
import { aboutRoutes } from "./about.routes";
import { achievementsRoutes } from "./achievements.routes";
import { adminRoutes } from "./admin.routes";
import { authRoutes } from "./auth.routes";
import { categoriesRoutes } from "./categories.routes";
import { eventsRoutes } from "./events.routes";
import { notificationsRoutes } from "./notifications.routes";
import { organizersRoutes } from "./organizers.routes";
import { profileRoutes } from "./profile.routes";
import { registrationsRoutes } from "./registrations.routes";
import { studentsRoutes } from "./students.routes";
import { uploadsRoutes } from "./uploads.routes";

/** Все маршруты API (префикс /api задаётся в app.ts) */
export const apiRouter = Router()
  .get("/health", (_req, res) => {
    res.json({ status: "ok" });
  })
  .use("/about", aboutRoutes)
  .use("/achievements", achievementsRoutes)
  .use("/admin", adminRoutes)
  .use("/auth", authRoutes)
  .use("/categories", categoriesRoutes)
  .use("/events", eventsRoutes)
  .use("/notifications", notificationsRoutes)
  .use("/organizers", organizersRoutes)
  .use("/profile", profileRoutes)
  .use("/registrations", registrationsRoutes)
  .use("/students", studentsRoutes)
  .use("/uploads", uploadsRoutes);
