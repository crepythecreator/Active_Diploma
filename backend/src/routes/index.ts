import { Router } from "express";
import { authRoutes } from "./auth.routes";
import { profileRoutes } from "./profile.routes";

/** Все маршруты API (префикс /api задаётся в app.ts) */
export const apiRouter = Router()
  .get("/health", (_req, res) => {
    res.json({ status: "ok" });
  })
  .use("/auth", authRoutes)
  .use("/profile", profileRoutes);
