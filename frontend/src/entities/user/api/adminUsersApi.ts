import { baseApi } from "@/shared/api";
import type { AdminUser, AdminUsersPage, AdminUsersQuery, AdminUserUpdate } from "../model/admin";

/** Администратор: список пользователей и изменение прав */
export const adminUsersApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getAdminUsers: build.query<AdminUsersPage, AdminUsersQuery>({
      query: (params) => ({ url: "/admin/users", params }),
      providesTags: ["AdminUser"],
    }),
    /** Роли, блокировка, подразделение; ответ кладётся в загруженные страницы списка */
    updateAdminUser: build.mutation<AdminUser, { id: string } & AdminUserUpdate>({
      query: ({ id, ...data }) => ({ url: `/admin/users/${id}`, method: "PATCH", data }),
      async onQueryStarted(_, { dispatch, queryFulfilled, getState }) {
        const { data } = await queryFulfilled;
        for (const { endpointName, originalArgs } of adminUsersApi.util.selectInvalidatedBy(getState(), ["AdminUser"])) {
          if (endpointName !== "getAdminUsers") continue;
          dispatch(
            adminUsersApi.util.updateQueryData("getAdminUsers", originalArgs as AdminUsersQuery, (page) => {
              const index = page.items.findIndex((u) => u.id === data.id);
              if (index >= 0) page.items[index] = data;
            }),
          );
        }
      },
      // Роли меняют разрезы статистики (организаторы); свои права - и сессию (вкладки шапки)
      invalidatesTags: ["Stats", "Session"],
    }),
  }),
});

export const { useGetAdminUsersQuery, useUpdateAdminUserMutation } = adminUsersApi;
