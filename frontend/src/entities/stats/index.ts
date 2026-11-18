export {
  statsApi,
  useGetAboutQuery,
  useGetGroupStatsQuery,
  useGetGroupStudentsQuery,
  useGetStatsOverviewQuery,
  useGetStudentStatsQuery,
} from "./api/statsApi";
export { attendanceRate, formatRate, isStatsPeriod, periodRange, STATS_PERIODS } from "./model/period";
export { fetchAdminStatsReport } from "./api/statsReport";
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
