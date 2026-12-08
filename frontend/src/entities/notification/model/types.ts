export type NotificationType =
  | "REGISTRATION_CONFIRMED"
  | "ATTENDANCE_MARKED"
  | "PRIZE_AWARDED"
  | "EVENT_UPDATED"
  | "EVENT_CANCELED"
  | "EVENT_COMPLETED"
  | "ROLE_CHANGED"
  /** Сообщение организатора всем участникам мероприятия */
  | "ORGANIZER_MESSAGE"
  | "REVIEW_REQUESTED"
  | "REVIEW_APPROVED"
  | "REVIEW_REJECTED"
  | "PROBLEM_REPORTED";

/** Уведомление внутри сайта (см. backend/src/models/Notification.ts) */
export interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  body?: string | null;
  /** Связанное мероприятие - по клику на уведомление открывается его страница */
  eventId?: string | null;
  /** ISO-дата создания */
  createdAt: string;
  isRead: boolean;
}
