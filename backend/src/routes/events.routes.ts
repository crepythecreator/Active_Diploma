import { Router } from "express";
import * as events from "../controllers/events.controller";
import * as registrations from "../controllers/registrations.controller";
import { requireAuth } from "../middleware/auth";
import { requireRole } from "../middleware/roles";
import { validate } from "../middleware/validate";
import { Role } from "../models/User";
import { createEventSchema, updateEventSchema } from "../validators/events.schema";

// Приложение открыто только вошедшим; запись текущего пользователя нужна в каждом ответе
export const eventsRoutes = Router()
  .use(requireAuth)
  .get("/", events.listEvents)
  // /mine — раньше /:id, иначе «mine» примут за id
  .get("/mine", requireRole(Role.ORGANIZER), events.listMine)
  .post("/", requireRole(Role.ORGANIZER), validate(createEventSchema), events.createEvent)
  .get("/:id", events.getEvent)
  .patch("/:id", requireRole(Role.ORGANIZER), validate(updateEventSchema), events.updateEvent)
  .delete("/:id", requireRole(Role.ORGANIZER), events.deleteEvent)
  .post("/:id/publish", requireRole(Role.ORGANIZER), events.publishEvent)
  .post("/:id/register", requireRole(Role.STUDENT), registrations.register)
  .delete("/:id/register", requireRole(Role.STUDENT), registrations.cancel);
