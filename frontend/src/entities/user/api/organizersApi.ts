import { baseApi } from "@/shared/api";
import type { OrganizerBrief } from "../model/organizer";

/** Поиск организаторов и права совместного редактирования мероприятия. */
export const organizersApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    searchOrganizers: build.query<OrganizerBrief[], string>({
      query: (q) => ({ url: "/organizers", params: { q } }),
      keepUnusedDataFor: 60,
    }),
    getEventEditors: build.query<OrganizerBrief[], string>({
      query: (eventId) => `/events/${eventId}/editors`,
      providesTags: (_result, _error, eventId) => [{ type: "EventEditor", id: eventId }],
    }),
    addEventEditor: build.mutation<OrganizerBrief[], { eventId: string; userId: string }>({
      query: ({ eventId, userId }) => ({ url: `/events/${eventId}/editors`, method: "POST", data: { userId } }),
      async onQueryStarted({ eventId }, { dispatch, queryFulfilled }) {
        const { data } = await queryFulfilled;
        dispatch(organizersApi.util.upsertQueryData("getEventEditors", eventId, data));
        dispatch(baseApi.util.invalidateTags([{ type: "Event", id: "MINE" }]));
      },
    }),
    removeEventEditor: build.mutation<OrganizerBrief[], { eventId: string; userId: string }>({
      query: ({ eventId, userId }) => ({ url: `/events/${eventId}/editors/${userId}`, method: "DELETE" }),
      async onQueryStarted({ eventId, userId }, { dispatch, queryFulfilled }) {
        const patch = dispatch(
          organizersApi.util.updateQueryData("getEventEditors", eventId, (list) =>
            list.filter((organizer) => organizer.userId !== userId),
          ),
        );
        try {
          const { data } = await queryFulfilled;
          dispatch(organizersApi.util.upsertQueryData("getEventEditors", eventId, data));
          dispatch(baseApi.util.invalidateTags([{ type: "Event", id: "MINE" }]));
        } catch {
          patch.undo();
        }
      },
    }),
  }),
});

export const {
  useSearchOrganizersQuery,
  useGetEventEditorsQuery,
  useAddEventEditorMutation,
  useRemoveEventEditorMutation,
} = organizersApi;
