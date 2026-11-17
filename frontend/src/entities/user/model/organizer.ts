/** Организатор в поиске и списке совместных редакторов мероприятия. */
export interface OrganizerBrief {
  userId: string;
  firstName: string;
  lastName: string;
  email: string;
  department: string | null;
}
