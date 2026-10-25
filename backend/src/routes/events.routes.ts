import { Router } from "express";
import * as events from "../controllers/events.controller";
import * as registrations from "../controllers/registrations.controller";
import { requireAuth } from "../middleware/auth";
import { requireRole } from "../middleware/roles";
import { Role } from "../models/User";

// Приложение открыто только вошедшим; запись текущего пользователя нужна в каждом ответе
export const eventsRoutes = Router()
  .use(requireAuth)
  .get("/", events.listEvents)
  .get("/:id", events.getEvent)
  .post("/:id/register", requireRole(Role.STUDENT), registrations.register)
  .delete("/:id/register", requireRole(Role.STUDENT), registrations.cancel);
