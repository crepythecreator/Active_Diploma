import { baseApi } from "@/shared/api";
import type { Category } from "../model/types";

export const categoryApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    // Справочник неизменный (сид) - держим в кэше сутки
    getCategories: build.query<Category[], void>({
      query: () => "/categories",
      providesTags: ["Category"],
      keepUnusedDataFor: 24 * 60 * 60,
    }),
  }),
});

export const { useGetCategoriesQuery } = categoryApi;
