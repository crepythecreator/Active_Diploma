import { Router } from "express";
import * as admin from "../controllers/admin.controller";
import { requireAuth } from "../middleware/auth";
import { requireRole } from "../middleware/roles";
import { validate } from "../middleware/validate";
import { Role } from "../models/User";
import { adminStatsReportSchema, updateCategoryResponsibleSchema, updateUserSchema } from "../validators/admin.schema";

/** Только администратор: пользователи и права, статистика */
export const adminRoutes = Router()
  .use(requireAuth, requireRole(Role.ADMIN))
  .get("/users", admin.listUsers)
  .patch("/users/:id", validate(updateUserSchema), admin.updateUser)
  .get("/organizers", admin.searchOrganizers)
  .get("/categories", admin.listCategories)
  .patch("/categories/:id", validate(updateCategoryResponsibleSchema), admin.updateCategoryResponsible)
  .get("/stats/overview", admin.overview)
  .get("/stats/report", admin.statsReport)
  .post("/stats/report", validate(adminStatsReportSchema), admin.customStatsReport)
  .post("/stats/report/preview", validate(adminStatsReportSchema), admin.customStatsReportPreview)
  .get("/stats/groups", admin.groups)
  .get("/stats/students", admin.groupStudents)
  .get("/stats/students/:id", admin.student);
