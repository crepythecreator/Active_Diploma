import type { Request, Response } from "express";
import { currentUser } from "../middleware/auth";
import { parseOrThrow } from "../middleware/validate";
import * as adminService from "../services/admin.service";
import * as statsService from "../services/stats.service";
import {
  adminUsersQuerySchema,
  groupStudentsQuerySchema,
  parseUserIdParam,
  statsPeriodSchema,
} from "../validators/admin.schema";

/** GET /admin/users */
export async function listUsers(req: Request, res: Response) {
  res.json(await adminService.listUsers(parseOrThrow(adminUsersQuerySchema, req.query)));
}

/** PATCH /admin/users/:id — роли, блокировка, подразделение */
export async function updateUser(req: Request, res: Response) {
  res.json(await adminService.updateUser(currentUser(req).id, parseUserIdParam(req.params.id), req.body));
}

/** GET /admin/stats/overview?from&to */
export async function overview(req: Request, res: Response) {
  res.json(await statsService.overview(parseOrThrow(statsPeriodSchema, req.query)));
}

/** GET /admin/stats/groups?from&to */
export async function groups(req: Request, res: Response) {
  res.json(await statsService.groups(parseOrThrow(statsPeriodSchema, req.query)));
}

/** GET /admin/stats/students?group&from&to — студенты группы */
export async function groupStudents(req: Request, res: Response) {
  res.json(await statsService.groupStudents(parseOrThrow(groupStudentsQuerySchema, req.query)));
}

/** GET /admin/stats/students/:id — карточка студента */
export async function student(req: Request, res: Response) {
  res.json(await statsService.student(parseUserIdParam(req.params.id)));
}
