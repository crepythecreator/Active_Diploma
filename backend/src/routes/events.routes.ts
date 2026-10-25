import { Router } from "express";
import * as events from "../controllers/events.controller";
import { requireAuth } from "../middleware/auth";

// Приложение открыто только вошедшим; запись текущего пользователя нужна в каждом ответе
export const eventsRoutes = Router()
  .use(requireAuth)
  .get("/", events.listEvents)
  .get("/:id", events.getEvent);
