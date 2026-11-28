import type { Request, Response } from "express";
import { currentUser } from "../middleware/auth";
import { parseOrThrow } from "../middleware/validate";
import * as adminService from "../services/admin.service";
import * as statsService from "../services/stats.service";
import * as categoriesService from "../services/categories.service";
import * as eventEditorsService from "../services/eventEditors.service";
import * as reportsService from "../services/reports.service";
import {
  adminUsersQuerySchema,
  groupStudentsQuerySchema,
  parseUserIdParam,
  statsPeriodSchema,
  adminOrganizerSearchSchema,
  adminStatsReportSchema,
} from "../validators/admin.schema";
import { parseCategoryIdParam } from "../validators/categories.schema";

/** GET /admin/users */
export async function listUsers(req: Request, res: Response) {
  res.json(await adminService.listUsers(parseOrThrow(adminUsersQuerySchema, req.query)));
}

/** PATCH /admin/users/:id - роли, блокировка, подразделение */
export async function updateUser(req: Request, res: Response) {
  res.json(await adminService.updateUser(currentUser(req).id, parseUserIdParam(req.params.id), req.body));
}

export async function listCategories(_req: Request, res: Response) {
  res.json(await categoriesService.listAdminCategories());
}

export async function updateCategoryResponsible(req: Request, res: Response) {
  res.json(await categoriesService.setResponsible(parseCategoryIdParam(req.params.id), req.body.responsibleId));
}

export async function searchOrganizers(req: Request, res: Response) {
  const { q } = parseOrThrow(adminOrganizerSearchSchema, req.query);
  res.json(await eventEditorsService.searchOrganizers(q));
}

/** GET /admin/stats/overview?from&to */
export async function overview(req: Request, res: Response) {
  res.json(await statsService.overview(parseOrThrow(statsPeriodSchema, req.query)));
}

/** GET /admin/stats/report?from&to — многолистовой XLSX по выбранному периоду. */
export async function statsReport(req: Request, res: Response) {
  const report = await reportsService.adminStatsReport(parseOrThrow(statsPeriodSchema, req.query));
  res
    .type("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")
    .attachment(report.fileName)
    .send(report.buffer);
}

/** POST /admin/stats/report — настраиваемый отчёт по студентам. */
export async function customStatsReport(req: Request, res: Response) {
  const report = await reportsService.customAdminStatsReport(req.body);
  res
    .type("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")
    .attachment(report.fileName)
    .send(report.buffer);
}

/** POST /admin/stats/report/preview — первые строки настраиваемого отчёта. */
export async function customStatsReportPreview(req: Request, res: Response) {
  res.json(await reportsService.customAdminStatsPreview(req.body));
}

/** GET /admin/stats/groups?from&to */
export async function groups(req: Request, res: Response) {
  res.json(await statsService.groups(parseOrThrow(statsPeriodSchema, req.query)));
}

/** GET /admin/stats/students?group&from&to - студенты группы */
export async function groupStudents(req: Request, res: Response) {
  res.json(await statsService.groupStudents(parseOrThrow(groupStudentsQuerySchema, req.query)));
}

/** GET /admin/stats/students/:id - карточка студента */
export async function student(req: Request, res: Response) {
  res.json(await statsService.student(parseUserIdParam(req.params.id)));
}
