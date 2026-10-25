import { Router } from "express";
import { authRoutes } from "./auth.routes";
import { eventsRoutes } from "./events.routes";
import { profileRoutes } from "./profile.routes";
import { registrationsRoutes } from "./registrations.routes";

/** Все маршруты API (префикс /api задаётся в app.ts) */
export const apiRouter = Router()
  .get("/health", (_req, res) => {
    res.json({ status: "ok" });
  })
  .use("/auth", authRoutes)
  .use("/events", eventsRoutes)
  .use("/profile", profileRoutes)
  .use("/registrations", registrationsRoutes);
