import { defaultSerializeQueryArgs } from "@reduxjs/toolkit/query/react";
import type { Category } from "@/entities/category";
import { baseApi } from "@/shared/api";
import type { EventDto, EventInput, EventReviewStatus, EventStatus, EventsQuery, OrganizerEventDto, PollResultsDto, PrizePlace } from "../model/types";

const LIST = { type: "Event" as const, id: "LIST" };
const MINE = { type: "Event" as const, id: "MINE" };
const REVIEW_QUEUE = { type: "Event" as const, id: "REVIEW_QUEUE" };

/** Пустые значения фильтров не попадают в URL - один и тот же набор фильтров = один ключ кэша */
const clean = (query: EventsQuery) =>
  Object.fromEntries(Object.entries(query).filter(([, v]) => v !== undefined && v !== ""));

export const eventApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    /** Доска: кэшируется отдельно для каждого набора фильтров */
    getEvents: build.query<EventDto[], EventsQuery>({
      query: (filters) => ({ url: "/events", params: clean(filters) }),
      // Ключ кэша - по очищенным фильтрам: { q: "" } и {} - один и тот же запрос
      serializeQueryArgs: ({ queryArgs, ...rest }) => defaultSerializeQueryArgs({ ...rest, queryArgs: clean(queryArgs) }),
      providesTags: (result) => [LIST, ...(result ?? []).map((e) => ({ type: "Event" as const, id: e.id }))],
    }),
    getEvent: build.query<EventDto, string>({
      query: (id) => `/events/${id}`,
      providesTags: (_r, _e, id) => [{ type: "Event", id }],
    }),
    /** Мероприятия организатора (черновики / активные / завершённые) */
    getMyEvents: build.query<OrganizerEventDto[], EventStatus | void>({
      query: (status) => ({ url: "/events/mine", params: status ? { status } : undefined }),
      providesTags: (result) => [MINE, ...(result ?? []).map((e) => ({ type: "Event" as const, id: e.id }))],
    }),
    /** То же GET /events/:id, но для редактора: у черновика даты могут быть пустыми */
    getEditableEvent: build.query<OrganizerEventDto, string>({
      query: (id) => `/events/${id}`,
      providesTags: (_r, _e, id) => [{ type: "Event", id }],
    }),
    getReviewAccess: build.query<{ canReview: boolean; categories: Category[] }, void>({
      query: () => "/events/review-access",
      providesTags: [{ type: "Event", id: "REVIEW_ACCESS" }],
    }),
    getReviewQueue: build.query<OrganizerEventDto[], void>({
      query: () => "/events/review-queue",
      providesTags: [REVIEW_QUEUE],
    }),

    /** Новый черновик; ответ редактор сам кладёт в кэш getEditableEvent перед переходом на адрес черновика */
    createEvent: build.mutation<OrganizerEventDto, EventInput>({
      query: (data) => ({ url: "/events", method: "POST", data }),
      invalidatesTags: [MINE],
    }),
    updateEvent: build.mutation<OrganizerEventDto, { id: string } & Partial<EventInput>>({
      query: ({ id, ...data }) => ({ url: `/events/${id}`, method: "PATCH", data }),
      invalidatesTags: (_r, _e, { id }) => [{ type: "Event", id }, LIST, MINE, REVIEW_QUEUE],
    }),
    /** Правки опубликованного - в черновик (студенты видят прежнюю версию до PATCH) */
    savePendingChanges: build.mutation<OrganizerEventDto, { id: string } & Partial<EventInput>>({
      query: ({ id, ...data }) => ({ url: `/events/${id}/pending`, method: "PUT", data }),
      invalidatesTags: (_r, _e, { id }) => [{ type: "Event", id }],
    }),
    /** Отменить неопубликованные правки */
    discardPendingChanges: build.mutation<OrganizerEventDto, string>({
      query: (id) => ({ url: `/events/${id}/pending`, method: "DELETE" }),
      invalidatesTags: (_r, _e, id) => [{ type: "Event", id }],
    }),
    deleteEvent: build.mutation<void, string>({
      query: (id) => ({ url: `/events/${id}`, method: "DELETE" }),
      invalidatesTags: (_r, _e, id) => [{ type: "Event", id }, LIST, MINE, REVIEW_QUEUE],
    }),
    /** Обложка: файл → адрес «/uploads/covers/…» для coverUrl. Content-Type с границей частей поставит браузер */
    uploadCover: build.mutation<{ url: string }, File>({
      query: (file) => {
        const data = new FormData();
        data.append("file", file);
        return { url: "/uploads/cover", method: "POST", data, headers: { "Content-Type": "multipart/form-data" } };
      },
    }),
    /** Закрыть запись досрочно (срок записи - сейчас) / открыть снова до начала */
    closeRegistration: build.mutation<EventDto, string>({
      query: (id) => ({ url: `/events/${id}/registration/close`, method: "POST" }),
      invalidatesTags: (_r, _e, id) => [{ type: "Event", id }, LIST, MINE],
    }),
    reopenRegistration: build.mutation<EventDto, string>({
      query: (id) => ({ url: `/events/${id}/registration/open`, method: "POST" }),
      invalidatesTags: (_r, _e, id) => [{ type: "Event", id }, LIST, MINE],
    }),
    /** Голос или переголосование: выбор целиком заменяет прежний; ответ - голосование с результатами */
    vote: build.mutation<EventDto, { id: string; optionIds: string[] }>({
      query: ({ id, optionIds }) => ({ url: `/events/${id}/vote`, method: "PUT", data: { optionIds } }),
      // Ответ сразу кладём в кэш страницы - результаты появляются без второго запроса; доска - перезапросом
      async onQueryStarted({ id }, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(eventApi.util.upsertQueryData("getEvent", id, data));
        } catch {
          // ошибку покажет компонент
        }
      },
      invalidatesTags: [LIST],
    }),
    /** Итоги своего голосования (организатор) */
    getPollResults: build.query<PollResultsDto, string>({
      query: (id) => `/events/${id}/poll-results`,
      providesTags: (_r, _e, id) => [{ type: "Event", id }],
    }),
    /** Призёры целиком (кто и какое место); ответ - места с призёрами - сразу в кэш страницы события */
    setWinners: build.mutation<PrizePlace[], { id: string; winners: { userId: string; place: number }[] }>({
      query: ({ id, winners }) => ({ url: `/events/${id}/winners`, method: "PUT", data: { winners } }),
      async onQueryStarted({ id }, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(eventApi.util.updateQueryData("getEvent", id, (event) => {
            event.places = data;
          }));
        } catch {
          // ошибку покажет компонент
        }
      },
    }),
    /** Призы отдельно (и у завершённого); ответ - места - в кэш страницы события вместе с призами */
    setPrizes: build.mutation<PrizePlace[], { id: string; prizes: string[] }>({
      query: ({ id, prizes }) => ({ url: `/events/${id}/prizes`, method: "PUT", data: { prizes } }),
      async onQueryStarted({ id, prizes }, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(eventApi.util.updateQueryData("getEvent", id, (event) => {
            event.prizes = prizes;
            event.places = data;
          }));
        } catch {
          // ошибку покажет компонент
        }
      },
    }),
    submitEventForReview: build.mutation<OrganizerEventDto, string>({
      query: (id) => ({ url: `/events/${id}/submit-review`, method: "POST" }),
      invalidatesTags: (_r, _e, id) => [{ type: "Event", id }, MINE, REVIEW_QUEUE],
    }),
    publishEvent: build.mutation<OrganizerEventDto, string>({
      query: (id) => ({ url: `/events/${id}/publish`, method: "POST" }),
      invalidatesTags: (_r, _e, id) => [{ type: "Event", id }, LIST, MINE],
    }),
    reviewEvent: build.mutation<{ eventId: string; reviewStatus: EventReviewStatus }, { id: string; decision: "APPROVE" | "REJECT"; comment?: string }>({
      query: ({ id, ...data }) => ({ url: `/events/${id}/review`, method: "POST", data }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: "Event", id },
        REVIEW_QUEUE,
        LIST,
        MINE,
      ],
    }),
  }),
});

export const {
  useGetEventsQuery,
  useGetEventQuery,
  useGetMyEventsQuery,
  useGetEditableEventQuery,
  useUploadCoverMutation,
  useCreateEventMutation,
  useUpdateEventMutation,
  useSavePendingChangesMutation,
  useDiscardPendingChangesMutation,
  useDeleteEventMutation,
  usePublishEventMutation,
  useCloseRegistrationMutation,
  useReopenRegistrationMutation,
  useVoteMutation,
  useGetPollResultsQuery,
  useSetWinnersMutation,
  useSetPrizesMutation,
  useSubmitEventForReviewMutation,
  useGetReviewAccessQuery,
  useGetReviewQueueQuery,
  useReviewEventMutation,
} = eventApi;

/** Подгрузить событие заранее (наведение на «Подробнее») - модалка откроется уже с данными */
export const usePrefetchEvent = () => eventApi.usePrefetch("getEvent", { ifOlderThan: 60 });
