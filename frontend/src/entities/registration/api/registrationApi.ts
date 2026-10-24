import { baseApi } from "@/shared/api";
import type { RegistrationDto, RegistrationStatus } from "../model/types";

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

    /** Организатор отмечает посещение — у студента меняются баллы (Profile) */
    markAttendance: build.mutation<void, { eventId: string; userId: string; status: RegistrationStatus }>({
      query: ({ eventId, userId, status }) => ({
        url: `/events/${eventId}/registrations/${userId}`,
        method: "PATCH",
        data: { status },
      }),
      invalidatesTags: (_r, _e, { eventId }) => [{ type: "Event", id: eventId }, "Registration", "Profile"],
    }),
  }),
});

export const {
  useGetMyRegistrationsQuery,
  useRegisterForEventMutation,
  useCancelRegistrationMutation,
  useMarkAttendanceMutation,
} = registrationApi;
