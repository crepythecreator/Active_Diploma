import { baseApi } from "@/shared/api";
import type { GroupStats, GroupStudent, StatsOverview, StatsPeriodRange, StudentStats } from "../model/types";

/** Статистика администратора: обзор мероприятий, группы, студенты группы, карточка студента */
export const statsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getStatsOverview: build.query<StatsOverview, StatsPeriodRange>({
      query: (params) => ({ url: "/admin/stats/overview", params }),
      providesTags: ["Stats"],
    }),
    getGroupStats: build.query<GroupStats[], StatsPeriodRange>({
      query: (params) => ({ url: "/admin/stats/groups", params }),
      providesTags: ["Stats"],
    }),
    getGroupStudents: build.query<GroupStudent[], StatsPeriodRange & { group: string }>({
      query: (params) => ({ url: "/admin/stats/students", params }),
      providesTags: ["Stats"],
    }),
    getStudentStats: build.query<StudentStats, string>({
      query: (id) => `/admin/stats/students/${id}`,
      providesTags: ["Stats"],
    }),
  }),
});

export const { useGetStatsOverviewQuery, useGetGroupStatsQuery, useGetGroupStudentsQuery, useGetStudentStatsQuery } = statsApi;
