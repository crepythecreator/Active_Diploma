import { baseApi } from "@/shared/api";
import type { PasswordChange, Profile, ProfileUpdate } from "../model/types";

export const profileApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getProfile: build.query<Profile, void>({
      query: () => "/profile",
      providesTags: ["Profile"],
    }),
    updateProfile: build.mutation<Profile, ProfileUpdate>({
      query: (data) => ({ url: "/profile", method: "PATCH", data }),
      // Имя в шапке берётся из сессии (/auth/me) - обновляем и её
      invalidatesTags: ["Session"],
      // Ответ сервера сразу кладём в кэш - без повторного GET
      async onQueryStarted(_, { dispatch, queryFulfilled }) {
        const { data } = await queryFulfilled;
        dispatch(profileApi.util.upsertQueryData("getProfile", undefined, data));
      },
    }),
    changePassword: build.mutation<void, PasswordChange>({
      query: (data) => ({ url: "/profile/password", method: "POST", data }),
    }),
  }),
});

export const { useGetProfileQuery, useUpdateProfileMutation, useChangePasswordMutation } = profileApi;
