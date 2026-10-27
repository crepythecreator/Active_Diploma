import { baseApi } from "@/shared/api";
import type { StudentBrief } from "../model/student";

/** Организатор: поиск студентов и команда организаторов-студентов мероприятия */
export const studentsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    /** Не меньше 2 символов; до 20 студентов по фамилии */
    searchStudents: build.query<StudentBrief[], string>({
      query: (q) => ({ url: "/students", params: { q } }),
      keepUnusedDataFor: 60,
    }),
    getStudentOrganizers: build.query<StudentBrief[], string>({
      query: (eventId) => ({ url: `/events/${eventId}/student-organizers` }),
      providesTags: (_r, _e, eventId) => [{ type: "StudentOrganizer", id: eventId }],
    }),
    /** В ответе - команда целиком, она и кладётся в кэш */
    addStudentOrganizer: build.mutation<StudentBrief[], { eventId: string; userId: string }>({
      query: ({ eventId, userId }) => ({ url: `/events/${eventId}/student-organizers`, method: "POST", data: { userId } }),
      async onQueryStarted({ eventId }, { dispatch, queryFulfilled }) {
        const { data } = await queryFulfilled;
        dispatch(studentsApi.util.upsertQueryData("getStudentOrganizers", eventId, data));
      },
    }),
    /** Убирается из списка сразу, при ошибке возвращается */
    removeStudentOrganizer: build.mutation<StudentBrief[], { eventId: string; userId: string }>({
      query: ({ eventId, userId }) => ({ url: `/events/${eventId}/student-organizers/${userId}`, method: "DELETE" }),
      async onQueryStarted({ eventId, userId }, { dispatch, queryFulfilled }) {
        const patch = dispatch(
          studentsApi.util.updateQueryData("getStudentOrganizers", eventId, (list) => list.filter((s) => s.userId !== userId)),
        );
        try {
          const { data } = await queryFulfilled;
          dispatch(studentsApi.util.upsertQueryData("getStudentOrganizers", eventId, data));
        } catch {
          patch.undo();
        }
      },
    }),
  }),
});

export const {
  useSearchStudentsQuery,
  useGetStudentOrganizersQuery,
  useAddStudentOrganizerMutation,
  useRemoveStudentOrganizerMutation,
} = studentsApi;
