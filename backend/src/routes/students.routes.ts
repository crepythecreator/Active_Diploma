import { Router } from "express";
import * as students from "../controllers/students.controller";
import { requireAuth } from "../middleware/auth";
import { requireRole } from "../middleware/roles";
import { Role } from "../models/User";

// Поиск студентов - организаторам, для команды мероприятия
export const studentsRoutes = Router().use(requireAuth).get("/", requireRole(Role.ORGANIZER), students.searchStudents);
