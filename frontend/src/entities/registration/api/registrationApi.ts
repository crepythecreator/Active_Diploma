import { baseApi } from "@/shared/api";
import type { EventParticipantDto, RegistrationDto } from "../model/types";

/** Тег списка участников одного мероприятия */
const participantsTag = (eventId: string) => ({ type: "Registration" as const, id: `EVENT-${eventId}` });

type MutationLifecycle<T> = {
  dispatch: (action: unknown) => unknown;
  queryFulfilled: Promise<{ data: T }>;
};

/** Сразу ставит статус строкам списка участников; при ошибке откатывает, при успехе — кладёт ответ сервера */
async function applyAttendanceOptimistically<T>(
  { dispatch, queryFulfilled }: MutationLifecycle<T>,
  eventId: string,
  userIds: string[],
  status: EventParticipantDto["status"],
  rowsOf: (data: T) => EventParticipantDto[],
) {
  const ids = new Set(userIds);
  const patch = dispatch(
    registrationApi.util.updateQueryData("getEventParticipants", eventId, (list) => {
      for (const p of list) if (ids.has(p.userId)) p.status = status;
    }),
  ) as { undo: () => void };
  try {
    const { data } = await queryFulfilled;
    const fresh = new Map(rowsOf(data).map((p) => [p.userId, p]));
    dispatch(
      registrationApi.util.updateQueryData("getEventParticipants", eventId, (list) =>
        list.map((p) => fresh.get(p.userId) ?? p),
      ),
    );
  } catch {
    patch.undo();
  }
}

export const registrationApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getMyRegistrations: build.query<RegistrationDto[], void>({
      query: () => "/registrations/mine",
      providesTags: ["Registration"],
    }),

    /** Запись на мероприятие: обновляет мероприятие (счётчик мест) и список своих записей */
    registerForEvent: build.mutation<void, string>({
      query: (eventId) => ({ url: `/events/${eventId}/register`, method: "POST" }),
      invalidatesTags: (_r, _e, eventId) => [{ type: "Event", id: eventId }, "Registration"],
    }),
    cancelRegistration: build.mutation<void, string>({
      query: (eventId) => ({ url: `/events/${eventId}/register`, method: "DELETE" }),
      invalidatesTags: (_r, _e, eventId) => [{ type: "Event", id: eventId }, "Registration"],
    }),

    /** Участники своего мероприятия (организатор) */
    getEventParticipants: build.query<EventParticipantDto[], string>({
      query: (eventId) => `/events/${eventId}/registrations`,
      providesTags: (_r, _e, eventId) => [participantsTag(eventId)],
    }),

    /**
     * Организатор отмечает посещение (или снимает отметку) — у студента меняются баллы.
     * Оптимистично: строка в списке меняется сразу, при ошибке — возвращается; ответ сервера кладётся поверх.
     */
    markAttendance: build.mutation<EventParticipantDto, { eventId: string; userId: string; status: EventParticipantDto["status"] }>({
      query: ({ eventId, userId, status }) => ({
        url: `/events/${eventId}/registrations/${userId}`,
        method: "PATCH",
        data: { status },
      }),
      onQueryStarted: ({ eventId, userId, status }, api) =>
        applyAttendanceOptimistically(api, eventId, [userId], status, (data) => [data]),
    }),

    /** Отметить (снять отметку) сразу нескольким — «Отметить всех»; так же оптимистично */
    markAttendanceMany: build.mutation<
      EventParticipantDto[],
      { eventId: string; userIds: string[]; status: EventParticipantDto["status"] }
    >({
      query: ({ eventId, userIds, status }) => ({
        url: `/events/${eventId}/registrations`,
        method: "PATCH",
        data: { userIds, status },
      }),
      onQueryStarted: ({ eventId, userIds, status }, api) =>
        applyAttendanceOptimistically(api, eventId, userIds, status, (data) => data),
    }),
  }),
});

export const {
  useGetMyRegistrationsQuery,
  useRegisterForEventMutation,
  useCancelRegistrationMutation,
  useGetEventParticipantsQuery,
  useMarkAttendanceMutation,
  useMarkAttendanceManyMutation,
} = registrationApi;
