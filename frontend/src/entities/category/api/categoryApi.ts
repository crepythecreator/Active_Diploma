import { baseApi } from "@/shared/api";
import type { AdminCategory, Category, ResponsibleOrganizer } from "../model/types";

export const categoryApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    // Справочник неизменный (сид) - держим в кэше сутки
    getCategories: build.query<Category[], void>({
      query: () => "/categories",
      providesTags: ["Category"],
      keepUnusedDataFor: 24 * 60 * 60,
    }),
    getAdminCategories: build.query<AdminCategory[], void>({
      query: () => "/admin/categories",
      providesTags: [{ type: "Category", id: "ADMIN" }],
    }),
    searchResponsibleOrganizers: build.query<(Omit<ResponsibleOrganizer, "id"> & { userId: string })[], string>({
      query: (q) => ({ url: "/admin/organizers", params: { q } }),
      keepUnusedDataFor: 60,
    }),
    updateCategoryResponsible: build.mutation<AdminCategory, { categoryId: string; responsibleId: string | null }>({
      query: ({ categoryId, responsibleId }) => ({
        url: `/admin/categories/${categoryId}`,
        method: "PATCH",
        data: { responsibleId },
      }),
      invalidatesTags: [{ type: "Event", id: "REVIEW_ACCESS" }],
      async onQueryStarted({ categoryId }, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(categoryApi.util.updateQueryData("getAdminCategories", undefined, (list) => {
            const index = list.findIndex((category) => category.id === categoryId);
            if (index >= 0) list[index] = data;
          }));
        } catch {
          // Ошибка отображается на странице.
        }
      },
    }),
  }),
});

export const {
  useGetCategoriesQuery,
  useGetAdminCategoriesQuery,
  useSearchResponsibleOrganizersQuery,
  useUpdateCategoryResponsibleMutation,
} = categoryApi;
