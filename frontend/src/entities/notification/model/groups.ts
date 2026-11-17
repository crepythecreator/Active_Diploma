import type { NotificationType } from "./types";

/** Разделы уведомлений - фильтры на странице «Уведомления» */
export type NotificationGroup = "messages" | "registrations" | "events" | "account";

export const NOTIFICATION_GROUPS: { value: NotificationGroup; label: string; types: NotificationType[] }[] = [
  { value: "messages", label: "Сообщения организаторов", types: ["ORGANIZER_MESSAGE"] },
  { value: "registrations", label: "Записи и посещения", types: ["REGISTRATION_CONFIRMED", "ATTENDANCE_MARKED", "PRIZE_AWARDED"] },
  {
    value: "events",
    label: "Изменения мероприятий",
    types: ["EVENT_UPDATED", "EVENT_CANCELED", "EVENT_COMPLETED", "REVIEW_REQUESTED", "REVIEW_APPROVED", "REVIEW_REJECTED"],
  },
  { value: "account", label: "Аккаунт", types: ["ROLE_CHANGED"] },
];

export const notificationGroupOf = (type: NotificationType): NotificationGroup =>
  NOTIFICATION_GROUPS.find((g) => g.types.includes(type))?.value ?? "events";
