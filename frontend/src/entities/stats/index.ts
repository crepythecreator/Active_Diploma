export {
  statsApi,
  useGetGroupStatsQuery,
  useGetGroupStudentsQuery,
  useGetStatsOverviewQuery,
  useGetStudentStatsQuery,
} from "./api/statsApi";
export { attendanceRate, formatRate, isStatsPeriod, periodRange, STATS_PERIODS } from "./model/period";
export type { StatsPeriod } from "./model/period";
export type {
  AttendanceCounts,
  GroupStats,
  GroupStudent,
  StatsOverview,
  StatsPeriodRange,
  StudentStats,
} from "./model/types";
