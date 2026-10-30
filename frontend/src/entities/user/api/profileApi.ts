import { baseApi } from "@/shared/api";
import type { AvatarUpload, PasswordChange, Profile, ProfileUpdate } from "../model/types";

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
    /** Фото профиля (кадр и исходник готовит features/profile-avatar); ответ - профиль, шапка - из обновлённой сессии */
    uploadAvatar: build.mutation<Profile, AvatarUpload>({
      query: ({ file, original, crop }) => {
        const data = new FormData();
        data.append("file", file, "avatar.jpg");
        if (original) data.append("original", original, "original.jpg");
        data.append("crop", JSON.stringify(crop));
        return { url: "/profile/avatar", method: "PUT", data, headers: { "Content-Type": "multipart/form-data" } };
      },
      invalidatesTags: ["Session"],
      async onQueryStarted(_, { dispatch, queryFulfilled }) {
        const { data } = await queryFulfilled;
        dispatch(profileApi.util.upsertQueryData("getProfile", undefined, data));
      },
    }),
    removeAvatar: build.mutation<Profile, void>({
      query: () => ({ url: "/profile/avatar", method: "DELETE" }),
      invalidatesTags: ["Session"],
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

export const {
  useGetProfileQuery,
  useUpdateProfileMutation,
  useChangePasswordMutation,
  useUploadAvatarMutation,
  useRemoveAvatarMutation,
} = profileApi;
