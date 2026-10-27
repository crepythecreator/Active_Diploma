/** Студент кратко: в поиске и в команде организаторов мероприятия */
export interface StudentBrief {
  userId: string;
  firstName: string;
  lastName: string;
  course: number | null;
  groupName: string | null;
}
