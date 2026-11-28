import { baseApi } from "@/shared/api";
import type { AdminCategory, Category, CategoryOrganizer, OrganizerCategory, ResponsibleOrganizer } from "../model/types";

export const categoryApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    // Справочник неизменный (сид) - держим в кэше сутки
    getCategories: build.query<Category[], void>({
      query: () => "/categories",
      providesTags: ["Category"],
      keepUnusedDataFor: 24 * 60 * 60,
    }),
    getOrganizerCategories: build.query<OrganizerCategory[], void>({
      query: () => "/categories/organizer-access",
      providesTags: [{ type: "Category", id: "ORGANIZER_ACCESS" }],
    }),
    getCategoryOrganizers: build.query<CategoryOrganizer[], string>({
      query: (id) => `/categories/${id}/organizers`,
      providesTags: (_data, _error, id) => [{ type: "Category", id: `ORGANIZERS:${id}` }],
    }),
    searchCategoryOrganizerCandidates: build.query<CategoryOrganizer[], { categoryId: string; q: string }>({
      query: ({ categoryId, q }) => ({ url: `/categories/${categoryId}/organizer-candidates`, params: { q } }),
      providesTags: (_data, _error, { categoryId }) => [{ type: "Category", id: `ORGANIZERS:${categoryId}` }],
    }),
    assignCategoryOrganizer: build.mutation<void, { categoryId: string; userId: string }>({
      query: ({ categoryId, userId }) => ({ url: `/categories/${categoryId}/organizers`, method: "POST", data: { userId } }),
      invalidatesTags: (_data, error, { categoryId }) => error ? [] : [
        { type: "Category", id: `ORGANIZERS:${categoryId}` },
        "AdminUser",
      ],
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
      invalidatesTags: (_data, error, { categoryId }) => error ? [] : [
        { type: "Event", id: "REVIEW_ACCESS" },
        { type: "Event", id: "REVIEW_QUEUE" },
        { type: "Category", id: "ORGANIZER_ACCESS" },
        { type: "Category", id: `ORGANIZERS:${categoryId}` },
      ],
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
  useGetOrganizerCategoriesQuery,
  useGetCategoryOrganizersQuery,
  useSearchCategoryOrganizerCandidatesQuery,
  useAssignCategoryOrganizerMutation,
  useGetAdminCategoriesQuery,
  useSearchResponsibleOrganizersQuery,
  useUpdateCategoryResponsibleMutation,
} = categoryApi;
