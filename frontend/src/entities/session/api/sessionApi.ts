import { baseApi } from "@/shared/api";
import type { LoginRequest, RegisterRequest, SessionUser } from "../model/types";

export const sessionApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    me: build.query<SessionUser, void>({
      query: () => "/auth/me",
      providesTags: ["Session"],
    }),
    login: build.mutation<SessionUser, LoginRequest>({
      query: (data) => ({ url: "/auth/login", method: "POST", data }),
      // Новый пользователь - кэш предыдущего не должен остаться
      async onQueryStarted(_, { dispatch, queryFulfilled }) {
        await queryFulfilled;
        dispatch(baseApi.util.invalidateTags(["Profile", "Registration", "Notification", "Event", "EventEditor", "Category"]));
      },
    }),
    /** Создаёт студента и сразу входит (сервер ставит cookie, как при входе) */
    register: build.mutation<SessionUser, RegisterRequest>({
      query: (data) => ({ url: "/auth/register", method: "POST", data }),
      async onQueryStarted(_, { dispatch, queryFulfilled }) {
        await queryFulfilled;
        dispatch(baseApi.util.invalidateTags(["Profile", "Registration", "Notification", "Event", "EventEditor", "Category"]));
      },
    }),
    logout: build.mutation<void, void>({
      query: () => ({ url: "/auth/logout", method: "POST" }),
      // После выхода чистим весь кэш: личные данные не должны остаться в памяти
      async onQueryStarted(_, { dispatch, queryFulfilled }) {
        await queryFulfilled;
        dispatch(baseApi.util.resetApiState());
      },
    }),
  }),
});

export const { useMeQuery, useLoginMutation, useRegisterMutation, useLogoutMutation } = sessionApi;
