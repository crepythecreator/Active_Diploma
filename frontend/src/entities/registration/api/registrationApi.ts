import { baseApi } from "@/shared/api";
import type { EventParticipantDto, RegistrationDto } from "../model/types";

/** Тег списка участников одного мероприятия */
const participantsTag = (eventId: string) => ({ type: "Registration" as const, id: `EVENT-${eventId}` });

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
     * Строку в списке обновляем сразу ответом сервера, без перезапроса всего списка.
     */
    markAttendance: build.mutation<EventParticipantDto, { eventId: string; userId: string; status: EventParticipantDto["status"] }>({
      query: ({ eventId, userId, status }) => ({
        url: `/events/${eventId}/registrations/${userId}`,
        method: "PATCH",
        data: { status },
      }),
      onQueryStarted: async ({ eventId }, { dispatch, queryFulfilled }) => {
        const { data } = await queryFulfilled.catch(() => ({ data: undefined }));
        if (!data) return;
        dispatch(
          registrationApi.util.updateQueryData("getEventParticipants", eventId, (list) => {
            const index = list.findIndex((p) => p.userId === data.userId);
            if (index >= 0) list[index] = data;
          }),
        );
      },
    }),
  }),
});

export const {
  useGetMyRegistrationsQuery,
  useRegisterForEventMutation,
  useCancelRegistrationMutation,
  useGetEventParticipantsQuery,
  useMarkAttendanceMutation,
} = registrationApi;
