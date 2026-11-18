export {
  statsApi,
  useGetAboutQuery,
  useGetGroupStatsQuery,
  useGetGroupStudentsQuery,
  useGetStatsOverviewQuery,
  useGetStudentStatsQuery,
} from "./api/statsApi";
export { attendanceRate, formatRate, isStatsPeriod, periodRange, STATS_PERIODS } from "./model/period";
export {
  ADMIN_STATS_REPORT_FIELDS,
  ADMIN_STATS_REPORT_GROUPS,
  DEFAULT_ADMIN_STATS_REPORT_FIELDS,
  fetchAdminStatsReport,
  fetchAdminStatsReportPreview,
} from "./api/statsReport";
export type { AdminStatsReportField, AdminStatsReportInput, AdminStatsReportPreview } from "./api/statsReport";
export type { StatsPeriod } from "./model/period";
export type {
  AboutSummary,
  AttendanceCounts,
  GroupStats,
  GroupStudent,
  StatsOverview,
  StatsPeriodRange,
  StudentStats,
} from "./model/types";
