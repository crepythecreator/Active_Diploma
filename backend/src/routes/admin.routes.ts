import { Router } from "express";
import * as admin from "../controllers/admin.controller";
import { requireAuth } from "../middleware/auth";
import { requireRole } from "../middleware/roles";
import { validate } from "../middleware/validate";
import { Role } from "../models/User";
import { updateUserSchema } from "../validators/admin.schema";

/** Только администратор: пользователи и права, статистика */
export const adminRoutes = Router()
  .use(requireAuth, requireRole(Role.ADMIN))
  .get("/users", admin.listUsers)
  .patch("/users/:id", validate(updateUserSchema), admin.updateUser)
  .get("/stats/overview", admin.overview)
  .get("/stats/groups", admin.groups)
  .get("/stats/students", admin.groupStudents)
  .get("/stats/students/:id", admin.student);
