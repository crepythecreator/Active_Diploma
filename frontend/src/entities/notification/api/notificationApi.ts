import { baseApi } from "@/shared/api";
import type { AppNotification } from "../model/types";

/** Как часто опрашивать сервер о новых уведомлениях (передаётся в pollingInterval) */
export const NOTIFICATIONS_POLLING_MS = 60_000;

export const notificationApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getNotifications: build.query<AppNotification[], void>({
      query: () => "/notifications",
      providesTags: ["Notification"],
    }),

    /** Оптимистично: точка пропадает сразу, при ошибке сервера - откат */
    markNotificationRead: build.mutation<void, string>({
      query: (id) => ({ url: `/notifications/${id}/read`, method: "PATCH" }),
      async onQueryStarted(id, { dispatch, queryFulfilled }) {
        const patch = dispatch(
          notificationApi.util.updateQueryData("getNotifications", undefined, (draft) => {
            const item = draft.find((n) => n.id === id);
            if (item) item.isRead = true;
          }),
        );
        queryFulfilled.catch(patch.undo);
      },
    }),
    /** Организатор: сообщение всем участникам своего мероприятия (уведомлением на сайте); sent - скольким отправлено */
    notifyEventParticipants: build.mutation<{ sent: number }, { eventId: string; message: string }>({
      query: ({ eventId, message }) => ({ url: `/events/${eventId}/notify`, method: "POST", data: { message } }),
    }),
    reportProblem: build.mutation<void, { message: string }>({
      query: (data) => ({ url: "/notifications/problem-reports", method: "POST", data }),
      invalidatesTags: (_result, error) => error ? [] : ["Notification"],
    }),
    markAllNotificationsRead: build.mutation<void, void>({
      query: () => ({ url: "/notifications/read-all", method: "POST" }),
      async onQueryStarted(_, { dispatch, queryFulfilled }) {
        const patch = dispatch(
          notificationApi.util.updateQueryData("getNotifications", undefined, (draft) => {
            draft.forEach((n) => (n.isRead = true));
          }),
        );
        queryFulfilled.catch(patch.undo);
      },
    }),
  }),
});

export const {
  useGetNotificationsQuery,
  useMarkNotificationReadMutation,
  useMarkAllNotificationsReadMutation,
  useNotifyEventParticipantsMutation,
  useReportProblemMutation,
} = notificationApi;

/** Число непрочитанных; компонент перерисовывается только при изменении числа */
export const useUnreadNotificationsCount = () =>
  useGetNotificationsQuery(undefined, {
    selectFromResult: ({ data }) => ({ count: data?.filter((n) => !n.isRead).length ?? 0 }),
  }).count;
