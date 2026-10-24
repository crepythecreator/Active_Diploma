export type NotificationType =
  | "REGISTRATION_CONFIRMED"
  | "ATTENDANCE_MARKED"
  | "EVENT_UPDATED"
  | "EVENT_CANCELED"
  | "EVENT_COMPLETED"
  | "ROLE_CHANGED";

/** Уведомление внутри сайта (см. backend/src/models/Notification.ts) */
export interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  body?: string | null;
  /** ISO-дата создания */
  createdAt: string;
  isRead: boolean;
}
