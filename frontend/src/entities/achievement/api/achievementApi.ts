import { baseApi } from "@/shared/api";
import type { AchievementsSummary } from "../model/types";

export const achievementApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    /**
     * Свои достижения. Меняются, когда организатор отмечает посещение (в другом браузере) -
     * поэтому при открытии страницы список обновляется, если ему больше минуты
     */
    getMyAchievements: build.query<AchievementsSummary, void>({
      query: () => "/achievements/mine",
      providesTags: ["Registration"],
    }),
  }),
});

export const { useGetMyAchievementsQuery } = achievementApi;
