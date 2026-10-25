import { defaultSerializeQueryArgs } from "@reduxjs/toolkit/query/react";
import { baseApi } from "@/shared/api";
import type { EventDto, EventInput, EventStatus, EventsQuery } from "../model/types";

const LIST = { type: "Event" as const, id: "LIST" };
const MINE = { type: "Event" as const, id: "MINE" };

/** Пустые значения фильтров не попадают в URL — один и тот же набор фильтров = один ключ кэша */
const clean = (query: EventsQuery) =>
  Object.fromEntries(Object.entries(query).filter(([, v]) => v !== undefined && v !== ""));

export const eventApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    /** Доска: кэшируется отдельно для каждого набора фильтров */
    getEvents: build.query<EventDto[], EventsQuery>({
      query: (filters) => ({ url: "/events", params: clean(filters) }),
      // Ключ кэша — по очищенным фильтрам: { q: "" } и {} — один и тот же запрос
      serializeQueryArgs: ({ queryArgs, ...rest }) => defaultSerializeQueryArgs({ ...rest, queryArgs: clean(queryArgs) }),
      providesTags: (result) => [LIST, ...(result ?? []).map((e) => ({ type: "Event" as const, id: e.id }))],
    }),
    getEvent: build.query<EventDto, string>({
      query: (id) => `/events/${id}`,
      providesTags: (_r, _e, id) => [{ type: "Event", id }],
    }),
    /** Мероприятия организатора (черновики / активные / завершённые) */
    getMyEvents: build.query<EventDto[], EventStatus | void>({
      query: (status) => ({ url: "/events/mine", params: status ? { status } : undefined }),
      providesTags: (result) => [MINE, ...(result ?? []).map((e) => ({ type: "Event" as const, id: e.id }))],
    }),

    createEvent: build.mutation<EventDto, EventInput>({
      query: (data) => ({ url: "/events", method: "POST", data }),
      invalidatesTags: [MINE],
    }),
    updateEvent: build.mutation<EventDto, { id: string } & Partial<EventInput>>({
      query: ({ id, ...data }) => ({ url: `/events/${id}`, method: "PATCH", data }),
      invalidatesTags: (_r, _e, { id }) => [{ type: "Event", id }, LIST, MINE],
    }),
    deleteEvent: build.mutation<void, string>({
      query: (id) => ({ url: `/events/${id}`, method: "DELETE" }),
      invalidatesTags: (_r, _e, id) => [{ type: "Event", id }, LIST, MINE],
    }),
    publishEvent: build.mutation<EventDto, string>({
      query: (id) => ({ url: `/events/${id}/publish`, method: "POST" }),
      invalidatesTags: (_r, _e, id) => [{ type: "Event", id }, LIST, MINE],
    }),
  }),
});

export const {
  useGetEventsQuery,
  useGetEventQuery,
  useGetMyEventsQuery,
  useCreateEventMutation,
  useUpdateEventMutation,
  useDeleteEventMutation,
  usePublishEventMutation,
} = eventApi;

/** Подгрузить событие заранее (наведение на «Подробнее») — модалка откроется уже с данными */
export const usePrefetchEvent = () => eventApi.usePrefetch("getEvent", { ifOlderThan: 60 });
