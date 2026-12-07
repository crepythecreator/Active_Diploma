import { createAction } from "@reduxjs/toolkit";
import { createApi, type BaseQueryFn } from "@reduxjs/toolkit/query/react";
import { axiosBaseQuery, type HttpError, type HttpRequest } from "./axiosBaseQuery";

/** Сервер ответил 401: сессия истекла. Слушает entities/session */
export const unauthorized = createAction("api/unauthorized");

let changingPassword: ReturnType<typeof axiosBaseQuery> | undefined;

const baseQuery: BaseQueryFn<HttpRequest, unknown, HttpError> = async (args, api, extra) => {
  const url = typeof args === "string" ? args : args.url;
  const request = axiosBaseQuery(args, api, extra);
  if (url === "/profile/password") changingPassword = request;
  const result = await request;
  if (changingPassword === request) changingPassword = undefined;

  if (result.error?.status === 401 && url !== "/auth/login") {
    // Запрос мог уйти со старой cookie одновременно со сменой пароля.
    await changingPassword;
    const current = await axiosBaseQuery("/auth/me", api, extra);
    if (current.error?.status === 401) api.dispatch(unauthorized());
    if (url === "/auth/me") return current;
  }
  return result;
};

/**
 * Единый API-клиент (RTK Query). Эндпоинты добавляются в слайсах entities через injectEndpoints.
 * Кэш общий: данные, полученные на одной странице, переиспользуются на другой без запроса.
 */
export const baseApi = createApi({
  reducerPath: "api",
  baseQuery,
  tagTypes: ["Session", "Profile", "Event", "Registration", "Notification", "Category", "AdminUser", "Stats", "StudentOrganizer", "EventEditor"],
  // Неиспользуемые данные живут в кэше 5 минут - переходы между страницами без повторных запросов
  keepUnusedDataFor: 300,
  refetchOnReconnect: true,
  endpoints: () => ({}),
});
