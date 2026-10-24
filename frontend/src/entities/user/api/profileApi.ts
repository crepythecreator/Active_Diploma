import { baseApi } from "@/shared/api";
import type { Profile, ProfileUpdate } from "../model/types";

export const profileApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getProfile: build.query<Profile, void>({
      query: () => "/profile",
      providesTags: ["Profile"],
    }),
    updateProfile: build.mutation<Profile, ProfileUpdate>({
      query: (data) => ({ url: "/profile", method: "PATCH", data }),
      // Ответ сервера сразу кладём в кэш — без повторного GET
      async onQueryStarted(_, { dispatch, queryFulfilled }) {
        const { data } = await queryFulfilled;
        dispatch(profileApi.util.upsertQueryData("getProfile", undefined, data));
      },
    }),
  }),
});

export const { useGetProfileQuery, useUpdateProfileMutation } = profileApi;
